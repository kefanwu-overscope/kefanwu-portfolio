'use strict';
// The seat's package, its fold and its kits in the real page: a small server of this folder, headless Chrome, and sample-tour.js served in
// place of the vine tour's data, the package in place of its model. Needs PLAYWRIGHT_MODULE (playwright-core and an installed Chrome).
//   node tools/seat-mk7-20261224/shoot.cjs <out dir> <WxH[xDPR]> <beat:seconds[:version],...> [page query]
// (version: how far the scene is, 0 to 1, whatever the time says)
// FULL=1: device pixels. EVAL: an expression to print from the page at the last time. PACK=<folder>: a trial build (build.mjs --out) instead of the tree's files.
const fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const [OUT, SIZE = '1440x900', TIMES = 'before:0.5', QUERY = ''] = process.argv.slice(2), ROOT = path.resolve(__dirname, '../..'), PACK = process.env.PACK;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const folder = (name) => PACK || path.join(ROOT, 'assets', name, name === 'studio-motion' ? 'seat-mk7-20270118' : 'seat-mk7-20261224');
const manifest = fs.readdirSync(folder('studio-motion')).find((f) => f.startsWith('manifest.')), kits = Object.fromEntries((fs.existsSync(folder('model-tour')) ? fs.readdirSync(folder('model-tour')) : []).filter((f) => f.endsWith('.glb.gz')).map((f) => [f.split('.')[0], f]));
// (the tour checks whose model it has: the package is served as that page's)
const model = fs.readFileSync(path.join(folder('studio-motion'), manifest), 'utf8').replace('"project":"seat"', '"project":"vineRobot"');
const server = http.createServer((request, response) => {
  const at = decodeURIComponent(new URL(request.url, 'http://x').pathname), own = at.match(/^\/assets\/(studio-motion|model-tour)\/seat-mk7-20261224\/(.+)$/);
  let file = own ? path.join(folder(own[1]), PACK ? (own[2].startsWith('manifest.') ? manifest : kits[own[2].split('.')[0]] || own[2]) : own[2]) : path.join(ROOT, at), body = null;
  if (at === '/assets/studio-motion/index.json') { const index = JSON.parse(fs.readFileSync(file)); index.projects.vineRobot = { manifest: `seat-mk7-20261224/${manifest}`, sha256: require('crypto').createHash('sha256').update(model).digest('hex') }; body = JSON.stringify(index); }
  if (own && own[2].startsWith('manifest.')) body = model;
  if (/^\/project-model-tour-vineRobot-20261223\.js/.test(at)) file = path.join(__dirname, 'sample-tour.js');
  if (at === '/project-case-3d.js') body = fs.readFileSync(file, 'utf8').replace(/\n +vineRobot: 'assets\/studio-motion\/vine-robot-[^\n]+/, '');
  if (!body && (!fs.existsSync(file) || !fs.statSync(file).isFile())) { response.writeHead(404); response.end(); return; }
  response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  response.end(body || fs.readFileSync(file));
});
(async () => {
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  fs.mkdirSync(OUT, { recursive: true });
  const [width, height, scale = 1] = SIZE.split('x').map(Number), browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] }), errors = [];
  try {
    const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: width < 700, hasTouch: width < 700 })).newPage();
    page.on('pageerror', (e) => errors.push(`pageerror ${String(e).slice(0, 600)}`));
    page.on('console', (m) => { if (m.type() === 'error' || /case-tour|Model tour|THREE/.test(m.text())) errors.push(`${m.type()} ${m.text().slice(0, 2500)}`); });
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    await page.goto(`http://127.0.0.1:${server.address().port}/case-study.html?project=vineRobot${QUERY ? `&${QUERY}` : ''}`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred, null, { timeout: 45000, polling: 50 }).catch(async (error) => { console.log(JSON.stringify({ errors }, null, 1)); throw error; });
    await page.evaluate(() => { const s = document.querySelector('.case-tour').getBoundingClientRect(), bar = document.querySelector('header')?.getBoundingClientRect().height || 0; window.scrollTo({ top: Math.max(0, s.top + scrollY - bar), behavior: 'instant' }); });
    const beats = await page.evaluate(() => Object.fromEntries(window.__caseTour.timeline.beats.map((beat) => [beat.id, beat.start]))), at = (key) => { const [id, s] = key.split(':'); return beats[id] + Number(s); };
    const seek = (key) => page.evaluate(([time, version]) => { window.__at = version; window.__caseTour.pause?.(); window.__caseTour.seekTime(time); }, [at(key), key.split(':')[2] === undefined ? undefined : Number(key.split(':')[2])]);
    await seek(TIMES.split(',')[0]);
    await page.waitForFunction(() => { const state = window.__caseTourRender.assetState?.(); return !state || (!state.busy && !state.waiting && Object.values(state.files).every((file) => file === 'ready' || file === 'failed')); }, null, { timeout: 30000, polling: 100 });
    for (const [k, key] of TIMES.split(',').entries()) {
      await seek(key);
      await page.evaluate(() => new Promise((done) => { let n = 0; const step = () => (++n >= 4 ? done() : requestAnimationFrame(step)); requestAnimationFrame(step); }));
      await page.screenshot({ path: path.join(OUT, `${process.env.NAME || 'f'}${String(k).padStart(3, '0')}_${key.replaceAll(':', '_')}.png`), scale: process.env.FULL ? 'device' : 'css' });
    }
    if (process.env.EVAL) console.log(JSON.stringify(await page.evaluate(process.env.EVAL), null, 1));
    console.log(JSON.stringify({ errors: [...new Set(errors)] }, null, 1));
  } finally { await browser.close(); server.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; server.close(); });
