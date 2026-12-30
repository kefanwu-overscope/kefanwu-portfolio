// Contrast of every word against what is really behind it: the page is shot once with the words hidden, and each word's colour is compared with the worst 2 % of those pixels.
// node contrast.cjs <pictures folder> <python with PIL> [screens]
const path = require('node:path'), fs = require('node:fs'), { execFileSync } = require('node:child_process'), { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright'), { serve } = require('./serve.cjs'), [pictures, python, screens = 'hall,start,play,result,countdown,paused,waiting,loading,pool,weld,guitar'] = process.argv.slice(2);
const PY = `
import sys,json
from PIL import Image
jobs=json.load(open(sys.argv[1]))
lin=lambda c:[(v/255/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4) for v in c]
lum=lambda c:sum(a*b for a,b in zip(lin(c),(.2126,.7152,.0722)))
low=[]
for j in jobs:
    im=Image.open(j['file']).convert('RGB')
    for t in j['texts']:
        x0,y0,x1,y1=[int(v) for v in t['box']]; px=list(im.crop((max(x0,0),max(y0,0),max(x1,x0+1),max(y1,y0+1))).getdata()); L=lum(t['color'])
        r=sorted((max(L,lum(p))+.05)/(min(L,lum(p))+.05) for p in px[::3]); low.append((round(r[int(len(r)*.02)],2),j['name'],t['text']))
low.sort(); print(len(low),'words, lowest:'); [print(*x) for x in low[:int(sys.argv[2])]]
`;
(async () => { const { server, origin } = await serve({ '/pictures/': path.resolve(pictures) }), browser = await chromium.launch({ channel: 'chrome' }), tmp = fs.mkdtempSync(path.join(process.env.TMP, 'contrast-')), jobs = [];
  try { for (const [size, width, height] of [['desk', 1440, 900], ['phone', 390, 844]]) { const page = await (await browser.newContext({ viewport: { width, height } })).newPage(); for (const screen of screens.split(',')) { await page.goto(`${origin}/tools/studio-play-20270119/look/look.html?screen=${screen}`); await page.waitForFunction(() => window.__ready);
    const texts = await page.evaluate(() => { const out = []; const walk = document.createTreeWalker(document.getElementById('layer'), NodeFilter.SHOW_TEXT); while (walk.nextNode()) { const n = walk.currentNode; if (!n.textContent.trim()) continue; const range = document.createRange(); range.selectNodeContents(n); const r = range.getBoundingClientRect(); if (r.width) out.push({ text: n.textContent.trim().slice(0, 40), box: [r.left, r.top, r.right, r.bottom], color: getComputedStyle(n.parentElement).color.match(/[\d.]+/g).slice(0, 3).map(Number) }); } for (const e of document.querySelectorAll('#layer .ink')) { const r = e.getBoundingClientRect(), lamp = e.closest('.play-count i'); out.push({ text: `letters: ${e.getAttribute('aria-label') || e.textContent.trim() || '?'}${lamp && !lamp.matches('.is-on') ? ' (lamp off)' : ''}`, box: [r.left, r.top, r.right, r.bottom], color: getComputedStyle(e).color.match(/[\d.]+/g).slice(0, 3).map(Number) }); } return out; });
    await page.addStyleTag({ content: '#layer * { color: transparent !important; }' }); const file = path.join(tmp, `${screen}-${size}.png`); await page.screenshot({ path: file }); jobs.push({ name: `${screen}-${size}`, file, texts }); } } } finally { await browser.close(); server.close(); }
  const list = path.join(tmp, 'jobs.json'), code = path.join(tmp, 'c.py'); fs.writeFileSync(list, JSON.stringify(jobs)); fs.writeFileSync(code, PY); console.log(execFileSync(python, ['-X', 'utf8', code, list, process.argv[5] || '14']).toString()); fs.rmSync(tmp, { recursive: true }); })();
