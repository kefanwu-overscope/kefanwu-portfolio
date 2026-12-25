'use strict';
// Pictures of the gasket and the air line's sample (sample-tour.js) in the real page, on the robot's new package (../vine-sample/serve.cjs):
//   node tools/model-tour/vine-gasket-air/shoot.cjs <out dir> <WxH[xDPR]> <beat> <seconds,... | from:to:fps>
// Seconds from the beat's start. FULL=1: device pixels, PNG. FILM=1: every picture a PNG of the stage and its words, f_0000.png on. BACK=1: every
// time is visited twice, in order and in a jumble, and the two pictures are compared: how many are the same to the bit, and in the rest how
// far apart the worst pixel is and how many pixels are more than two levels (of 255) apart, over 20 of which fail (KEEP=1 writes the ones that differ).
// BACK=2: the same twice in the same order, for how much two pictures differ with no seek back between them. EVAL: an
// expression to print after each picture. Needs PLAYWRIGHT_MODULE and an installed Chrome.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { serve } = require('../vine-sample/serve.cjs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const [OUT, SIZE = '1486x750', BEAT = 'gasket', TIMES = '1'] = process.argv.slice(2), ROOT = path.resolve(__dirname, '../../..');
const times = /:/.test(TIMES) ? (([a, b, fps]) => Array.from({ length: Math.round((b - a) * fps) }, (unused, k) => a + k / fps))(TIMES.split(':').map(Number)) : TIMES.split(',').map(Number);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const site = await serve(), [width, height, scale = 1] = SIZE.split('x').map(Number), errors = [];
  const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
  try {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: width < 700, hasTouch: width < 700 }), page = await context.newPage();
    page.on('pageerror', (e) => errors.push(`pageerror ${String(e.stack || e).slice(0, 700)}`));
    // (warning X4122 is three.js's own environment-map shader, on every page of the site)
    page.on('console', (m) => { if (/warning X4122/.test(m.text()) && !/error/i.test(m.text())) return; if (m.type() === 'error' || /case-tour|Model tour|THREE/.test(m.text())) errors.push(`${m.type()} ${m.text().slice(0, 1500)}`); });
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    const sample = fs.readFileSync(path.join(__dirname, 'sample-tour.js'), 'utf8'), steps = 4;
    await page.route('**/project-model-tour-vineRobot-20261223.js*', (route) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: sample }));
    // (what the page writes before the tour has loaded, and the phone's caption box, for this sample's own number of steps)
    await page.route('**/case-study.js*', (route) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: fs.readFileSync(path.join(ROOT, 'case-study.js'), 'utf8').replace(/(vineRobot: \{ id: '[^']+', module: '\d+', steps: )\d+,( chapters: \[\[.*?\]\],)?/, `$1${steps}, chapters: [["Design",${steps}]],`) }));
    await page.route('**/project-model-tour-20261221.css*', (route) => route.fulfill({ contentType: 'text/css; charset=utf-8', body: fs.readFileSync(path.join(ROOT, 'project-model-tour-20261221.css'), 'utf8').replaceAll('data-tour-steps="14"', `data-tour-steps="${steps}"`) }));
    await page.goto(`${site.base}/case-study.html?project=vineRobot`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred, null, { timeout: 90000, polling: 100 })
      .catch(async (error) => { console.log(JSON.stringify({ errors, state: await page.evaluate(() => ({ tour: window.__caseTour?.getState?.(), render: window.__caseTourRender?.getState?.() })) }, null, 1).slice(0, 4000)); throw error; });
    await page.evaluate(() => { window.__caseTour.pause?.(); const s = document.querySelector('.case-tour').getBoundingClientRect(), bar = document.querySelector('header')?.getBoundingClientRect().height || 0; window.scrollTo({ top: Math.max(0, s.top + scrollY - bar), behavior: 'instant' }); });
    const beat = await page.evaluate((id) => { const { start, end } = window.__caseTour.timeline.beats.find((one) => one.id === id); return { start, end }; }, BEAT);
    const go = async (t, n = 4) => {
      await page.evaluate((time) => { window.__caseTour.pause?.(); window.__caseTour.seekTime(time); }, beat.start + t + 1e-4);
      await page.evaluate((count) => new Promise((done) => { let k = 0; const step = () => (++k >= count ? done() : requestAnimationFrame(step)); requestAnimationFrame(step); }), n);
    };
    await go((beat.end - beat.start) / 2, 20); await page.waitForTimeout(400);
    if (process.env.BACK) {
      await page.addStyleTag({ content: '.case-tour * { visibility: hidden !important; } .case-tour canvas { visibility: visible !important; }' });
      const shot = async (t) => { await go(t); const picture = await page.locator('.case-tour canvas').first().screenshot(); return { picture, sum: crypto.createHash('sha1').update(picture).digest('hex') }; };
      const first = []; for (const t of times) first.push(await shot(t));
      const jumble = (k) => (k * 0.618034 + 0.37) % 1, again = []; for (const k of times.map((unused, i) => i).sort((a, b) => (process.env.BACK === '2' ? a - b : jumble(a) - jumble(b)))) again[k] = await shot(times[k]);
      const differ = times.map((t, k) => k).filter((k) => first[k].sum !== again[k].sum);
      if (process.env.KEEP) for (const k of differ) for (const [name, { picture }] of [['a', first[k]], ['b', again[k]]]) fs.writeFileSync(path.join(OUT, `${name}_${times[k].toFixed(2)}.png`), picture);
      // (the page's own canvas reads the two pictures)
      const apart = await page.evaluate(async (pairs) => { const pixels = async (b64) => { const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob()), c = new OffscreenCanvas(image.width, image.height).getContext('2d'); c.drawImage(image, 0, 0); return c.getImageData(0, 0, image.width, image.height).data; };
        const out = []; for (const [a, b] of pairs) { const [A, B] = [await pixels(a), await pixels(b)]; let most = 0, over = 0, any = 0; for (let i = 0; i < A.length; i += 4) { const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); most = Math.max(most, d); any += d > 0; over += d > 2; } out.push([any, most, over]); } return out; }, differ.map((k) => [first[k].picture.toString('base64'), again[k].picture.toString('base64')]));
      const most = (n) => apart.reduce((v, row) => Math.max(v, row[n]), 0);
      console.log(JSON.stringify({ size: SIZE, beat: BEAT, again: process.env.BACK === '2' ? 'in order' : 'in a jumble', times: times.length, sameToTheBit: times.length - differ.length, mostPixelsApart: most(0), levels: most(1), pixelsOverTwoLevels: most(2) }));
      if (most(2) > 20) process.exitCode = 1;
    } else {
      const film = Boolean(process.env.FILM), clip = film ? await page.evaluate(() => { const a = document.querySelector('.case-tour').getBoundingClientRect(), c = document.querySelector('.tour-controls').getBoundingClientRect(), y = Math.max(0, a.top); return { x: 0, y, width: innerWidth, height: 2 * Math.floor(Math.min(innerHeight - y, c.top - y) / 2) }; }) : undefined;
      for (const [k, t] of times.entries()) {
        await go(t, film ? 2 : 4);
        const name = film ? `f_${String(k).padStart(4, '0')}` : `${BEAT}_${t.toFixed(2)}`;
        await page.screenshot(process.env.FULL || film ? { path: path.join(OUT, `${name}.png`), scale: process.env.FULL ? 'device' : 'css', clip } : { path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 93, scale: 'css' });
        if (process.env.EVAL) console.log(t.toFixed(2), JSON.stringify(await page.evaluate(process.env.EVAL)));
      }
      console.log(JSON.stringify({ size: SIZE, beat: BEAT, pictures: times.length, duration: beat.end - beat.start, clip }));
    }
    console.log(JSON.stringify({ errors: [...new Set(errors)] }));
    if (errors.length) process.exitCode = 1;
  } finally { await browser.close(); await site.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
