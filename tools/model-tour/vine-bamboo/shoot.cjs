'use strict';
// A small sample tour in the real page: a small server of this folder, headless Chrome, and the
// sample served in place of the vine tour's data module. Needs PLAYWRIGHT_MODULE (playwright-core and an installed Chrome).
//   node tools/model-tour/vine-bamboo/shoot.cjs <out dir> <WxH[xDPR]> <beat> <seconds,... | from:to:fps>
// SAMPLE: the sample tour, by its path from the repository's root (default tools/model-tour/vine-bodies/sample-tour.js: beats round, 8 s, and
// nose, the round end close by); times are seconds into the beat. FULL=1: device pixels, PNG. CLIP=1: the tour's stage and controls only.
// PORT: the server's port (default: any free one). SLOW=n: the CPU n times slower, and the longest frames printed (with a from:to:fps range
// the beat is played, not stepped). BACK=1: every time is visited twice, in order and in a jumble, and the pictures are compared (KEEP=1 writes both).
const fs = require('fs'), http = require('http'), path = require('path'), crypto = require('crypto');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const [OUT, SIZE = '1440x900', BEAT = 'round', TIMES = '5'] = process.argv.slice(2), ROOT = path.resolve(__dirname, '../../..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((request, response) => {
  const file = path.join(ROOT, decodeURIComponent(new URL(request.url, 'http://x').pathname));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404); response.end(); return; }
  response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(response);
});
const times = /:/.test(TIMES) ? (([a, b, fps]) => Array.from({ length: Math.round((b - a) * fps) + 1 }, (unused, k) => a + k / fps))(TIMES.split(':').map(Number)) : TIMES.split(',').map(Number);
(async () => {
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(Number(process.env.PORT || 0), '127.0.0.1', resolve); });
  fs.mkdirSync(OUT, { recursive: true });
  const [width, height, scale = 1] = SIZE.split('x').map(Number), browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: width < 700, hasTouch: width < 700 }), page = await context.newPage();
    page.on('pageerror', (e) => errors.push(`pageerror ${String(e).slice(0, 400)}`));
    // (warning X4122 is three.js's own environment-map shader, PMREMGGXConvolution, on every page of the site; nothing of this folder's)
    page.on('console', (m) => { if (/warning X4122/.test(m.text()) && !/error/i.test(m.text())) return; if (m.type() === 'error' || /case-tour|Model tour|THREE/.test(m.text())) errors.push(`${m.type()} ${m.text().slice(0, 1500)}`); });
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    // (the sample is made on the model the pinned story shows, assets/studio-motion/index.json's)
    await page.route('**/project-case-3d.js*', (route) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: fs.readFileSync(path.join(ROOT, 'project-case-3d.js'), 'utf8').replace(/\n +vineRobot: 'assets\/studio-motion\/vine-robot-[^\n]+/, '') }));
    await page.route('**/project-model-tour-vineRobot-20261223.js*', (route) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: fs.readFileSync(path.join(ROOT, process.env.SAMPLE || 'tools/model-tour/vine-bodies/sample-tour.js')) }));
    await page.goto(`http://127.0.0.1:${server.address().port}/case-study.html?project=vineRobot`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred, null, { timeout: 45000, polling: 50 }).catch(async (error) => { console.log(JSON.stringify({ errors, state: await page.evaluate(() => ({ tour: window.__caseTour?.getState?.(), render: window.__caseTourRender?.getState?.() })) }, null, 1)); throw error; });
    await page.evaluate(() => { const s = document.querySelector('.case-tour').getBoundingClientRect(), bar = document.querySelector('header')?.getBoundingClientRect().height || 0; window.scrollTo({ top: Math.max(0, s.top + scrollY - bar), behavior: 'instant' }); });
    const start = await page.evaluate((id) => window.__caseTour.timeline.beats.find((beat) => beat.id === id).start, BEAT);
    const clip = process.env.CLIP ? await page.evaluate(() => { const r = document.querySelector('.case-tour').getBoundingClientRect(), c = document.querySelector('.tour-controls').getBoundingClientRect(), top = Math.max(0, r.top); return { x: 0, y: top, width: innerWidth, height: Math.min(innerHeight - top, c.bottom + 8 - top) }; }) : undefined;
    const go = async (t) => {
      await page.evaluate((time) => { window.__caseTour.pause?.(); window.__caseTour.seekTime(time); }, start + t + 1e-4);
      await page.evaluate(() => new Promise((done) => { let n = 0; const step = () => (++n >= 4 ? done() : requestAnimationFrame(step)); requestAnimationFrame(step); }));
    };
    if (process.env.SLOW) {
      await go(times[0]);
      const cdp = await context.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.SLOW) });
      const seen = await page.evaluate(([from, to]) => new Promise((done) => { const gaps = []; let last = 0; const tour = window.__caseTour; tour.seekTime(from); tour.play(); const step = (now) => { const t = tour.getState().t; if (last) gaps.push([+(now - last).toFixed(1), +(t - from).toFixed(2)]); last = now; if (t >= to || gaps.length > 6000) done(gaps); else requestAnimationFrame(step); }; requestAnimationFrame(step); }), [start + times[0], start + times[times.length - 1]]);
      const sorted = seen.map(([g]) => g).sort((a, b) => a - b), pick = (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
      console.log(JSON.stringify({ slow: process.env.SLOW, frames: seen.length, median: pick(0.5), p95: pick(0.95), longest: [...seen].sort((a, b) => b[0] - a[0]).slice(0, 6) }));
    } else if (process.env.BACK) {
      // (the drawing alone: the page's caption lies over it on a wide screen, and the browser smooths that text a little differently from time to time)
      await page.addStyleTag({ content: '.case-tour * { visibility: hidden !important; } .case-tour canvas { visibility: visible !important; }' });
      const shot = async (t, name) => { await go(t); const picture = await page.locator('.case-tour canvas').first().screenshot(); if (process.env.KEEP) fs.writeFileSync(path.join(OUT, `${name}_${t.toFixed(2)}.png`), picture); return crypto.createHash('sha1').update(picture).digest('hex'); };
      const first = []; for (const t of times) first.push(await shot(t, 'a'));
      const jumble = (k) => (k * 0.618034 + 0.37) % 1, order = times.map((unused, k) => k).sort((a, b) => jumble(a) - jumble(b)), again = []; for (const k of order) again[k] = await shot(times[k], 'b');
      console.log(JSON.stringify({ times: times.length, same: first.filter((h, k) => h === again[k]).length }));
    } else for (const [k, t] of times.entries()) {
      await go(t);
      const file = path.join(OUT, `f${String(k).padStart(4, '0')}_${t.toFixed(2)}`);
      if (process.env.FULL) await page.screenshot({ path: `${file}.png`, scale: 'device', clip });
      else await page.screenshot({ path: `${file}.jpg`, type: 'jpeg', quality: 92, scale: 'css', clip });
    }
    console.log(JSON.stringify({ frames: times.length, errors: [...new Set(errors)] }, null, 1));
    if (errors.length) process.exitCode = 1;
  } finally { await browser.close(); server.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; server.close(); });
