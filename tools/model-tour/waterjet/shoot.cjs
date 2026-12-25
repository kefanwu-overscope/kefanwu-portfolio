'use strict';
// The sheet-cutting kit's sample in the real page: a small server of this folder, headless Chrome, and the sample's data
// module served in place of the vine tour's. Needs PLAYWRIGHT_MODULE (playwright-core and an installed Chrome).
//   node tools/model-tour/waterjet/shoot.cjs <out dir> <WxH[xDPR]> <seconds,... | from:to:fps> [page query, e.g. bare]
// Times are seconds into the beat. FULL=1: device pixels, PNG. EVAL: an expression to print from the page at the last time. PORT: the server's port (default: any free one).
// STILL=1: a visitor who asked for less motion. NOFILE=1: the machine's file never comes.
const fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const [OUT, SIZE = '1440x900', TIMES = '5', QUERY = ''] = process.argv.slice(2), ROOT = path.resolve(__dirname, '../../..'), PORT = Number(process.env.PORT || 0);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((request, response) => {
  const file = path.join(ROOT, decodeURIComponent(new URL(request.url, 'http://x').pathname));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404); response.end(); return; }
  response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(response);
});
const times = /:/.test(TIMES) ? (([a, b, fps]) => Array.from({ length: Math.round((b - a) * fps) + 1 }, (unused, k) => a + k / fps))(TIMES.split(':').map(Number)) : TIMES.split(',').map(Number);
(async () => {
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(PORT, '127.0.0.1', resolve); });
  fs.mkdirSync(OUT, { recursive: true });
  const [width, height, scale = 1] = SIZE.split('x').map(Number), browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: width < 700, hasTouch: width < 700, reducedMotion: process.env.STILL ? 'reduce' : 'no-preference' }), page = await context.newPage();
    page.on('pageerror', (e) => errors.push(`pageerror ${String(e).slice(0, 400)}`));
    page.on('console', (m) => { if (m.type() === 'error' || /case-tour|Model tour|THREE/.test(m.text())) errors.push(`${m.type()} ${m.text().slice(0, 1500)}`); });
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    // (the sample is made on the model the pinned story shows, assets/studio-motion/index.json's)
    await page.route('**/project-case-3d.js*', (route) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: fs.readFileSync(path.join(ROOT, 'project-case-3d.js'), 'utf8').replace(/\n +vineRobot: 'assets\/studio-motion\/vine-robot-[^\n]+/, '') }));
    await page.route('**/project-model-tour-vineRobot-20261223.js*', (route) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: fs.readFileSync(path.join(__dirname, 'sample-tour.js')) }));
    if (process.env.NOFILE) await page.route('**/waterjet.glb.gz', (route) => route.abort());
    await page.goto(`http://127.0.0.1:${server.address().port}/case-study.html?project=vineRobot${QUERY ? `&${QUERY}` : ''}`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred, null, { timeout: 45000, polling: 50 }).catch(async (error) => { console.log(JSON.stringify({ errors, state: await page.evaluate(() => ({ tour: window.__caseTour?.getState?.(), render: window.__caseTourRender?.getState?.() })) }, null, 1)); throw error; });
    await page.evaluate(() => { const s = document.querySelector('.case-tour').getBoundingClientRect(), bar = document.querySelector('header')?.getBoundingClientRect().height || 0; window.scrollTo({ top: Math.max(0, s.top + scrollY - bar), behavior: 'instant' }); });
    const start = await page.evaluate(() => window.__caseTour.timeline.beats.find((beat) => beat.id === 'sheet').start);
    // (the loaded machine: asked for by the first jump into the beat, waited for once)
    await page.evaluate((time) => { window.__caseTour.pause?.(); window.__caseTour.seekTime(time); }, start + times[0]);
    await page.waitForFunction(() => { const state = window.__caseTourRender.assetState?.(); return !state || (!state.busy && !state.waiting && Object.values(state.files).every((file) => file === 'ready' || file === 'failed')); }, null, { timeout: 30000, polling: 100 });
    for (const [k, t] of times.entries()) {
      await page.evaluate((time) => { window.__caseTour.pause?.(); window.__caseTour.seekTime(time); }, start + t + 1e-4);
      await page.evaluate(() => new Promise((done) => { let n = 0; const step = () => (++n >= 4 ? done() : requestAnimationFrame(step)); requestAnimationFrame(step); }));
      const file = path.join(OUT, `f${String(k).padStart(4, '0')}_${t.toFixed(2)}`);
      if (process.env.FULL) await page.screenshot({ path: `${file}.png`, scale: 'device' });
      else await page.screenshot({ path: `${file}.jpg`, type: 'jpeg', quality: 92, scale: 'css' });
    }
    if (process.env.EVAL) console.log(JSON.stringify(await page.evaluate(process.env.EVAL), null, 1));
    console.log(JSON.stringify({ frames: times.length, errors: [...new Set(errors)] }, null, 1));
  } finally { await browser.close(); server.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; server.close(); });
