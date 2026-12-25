'use strict';
// Pictures of the carbon seat's tour in the real page (this folder's site on a local port, headless Chrome), by seeking the tour's own clock, for
// several stage sizes in one Chrome:
//   node tools/model-tour/carbon-tour/shoot.cjs <out dir> <WxH[xDPR][,WxH...]> <times>
// times: seconds of the tour, or beat:seconds, comma separated ("end": its end); or from:to:fps with FILM=1 (every picture of a stretch); or
// SHEET=5, so many pictures of every beat (times 0) or of the beats named. STAGE=1: the stage and its words only. PNG=1: device pixels, PNG.
// PROJECT (default carbonSeat), PAGE (default case-study.html), QUERY (more of the address). EVAL: an expression printed from the page after each
// picture. STILL=1: a visitor who asked for less motion. NOFILE=1: the tour's own files never come. RAW=1: no wait for a tour (one picture after
// three seconds). VARIANT=file.js: this file in place of the project's tour module (it may import the real one with ?real behind its name), to try
// views. SWAP=name.js=file.js: this file in place of that one of the site. ROOT: another copy of the site to serve. Needs PLAYWRIGHT_MODULE and an installed Chrome.
const fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const ROOT = path.resolve(process.env.ROOT || path.join(__dirname, '../../..')), [OUT, SIZES = '1486x750', TIMES = '0'] = process.argv.slice(2);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
exports.serve = (port = 0) => {
  const server = http.createServer((request, response) => {
    const at = decodeURIComponent(new URL(request.url, 'http://x').pathname), file = path.join(ROOT, at.endsWith('/') ? `${at}index.html` : at);
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404); return response.end(); }
    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    return fs.createReadStream(file).pipe(response);
  });
  return new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', () => resolve({ base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((done) => { server.closeAllConnections?.(); server.close(done); }) })); });
};
exports.launch = () => chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
exports.open = async (browser, base, size, { project = 'carbonSeat', still = false, nofile = false, raw = false, page: name = 'case-study.html', query = '', init = null, variant = null, swap = null } = {}) => {
  const [width, height, scale = 1] = size.split('x').map(Number), errors = [];
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: width < 700, hasTouch: width < 700, reducedMotion: still ? 'reduce' : 'no-preference' }), page = await context.newPage();
  const close = () => context.close();
  try {
    page.on('pageerror', (e) => errors.push(`pageerror ${String(e.stack || e).slice(0, 900)}`));
    page.on('console', (m) => { if (m.type() === 'error' || /case-tour|Model tour|THREE/.test(m.text())) errors.push(`${m.type()} ${m.text().slice(0, 2500)}`); });
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    page.on('requestfailed', (r) => { if (!nofile) errors.push(`failed ${r.url()} ${r.failure()?.errorText}`); });
    if (init) await page.addInitScript(init);
    if (variant) await page.route(new RegExp(`/project-model-tour-${project}-\\d+\\.js$`), (route) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: fs.readFileSync(variant, 'utf8') }));
    if (swap) { const [name, file] = swap.split('='); await page.route((url) => url.pathname === `/${name}`, (route) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: fs.readFileSync(file, 'utf8') })); }
    if (nofile) await page.route('**/assets/model-tour/**', (route) => route.abort());
    await page.goto(`${base}/${name}?project=${project}${query}`, { waitUntil: 'load', timeout: 90000 });
    if (raw) { await page.waitForTimeout(3000); return { page, errors, beats: [], duration: 0, close }; }
    await page.waitForFunction(() => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred, null, { timeout: 90000, polling: 100 })
      .catch(async (error) => { console.log(JSON.stringify({ errors, state: await page.evaluate(() => ({ tour: window.__caseTour?.getState?.(), render: window.__caseTourRender?.getState?.() })) }, null, 1)); throw error; });
    await page.evaluate(() => { window.__caseTour.pause?.(); const s = document.querySelector('.case-tour').getBoundingClientRect(), bar = document.querySelector('header')?.getBoundingClientRect().height || 0; window.scrollTo({ top: Math.max(0, s.top + scrollY - bar), behavior: 'instant' }); });
    const frames = (n) => page.evaluate((count) => new Promise((done) => { let k = 0; const step = () => (++k >= count ? done() : requestAnimationFrame(step)); requestAnimationFrame(step); }), n);
    const seek = async (time) => { await page.evaluate((at) => { window.__caseTour.pause?.(); window.__caseTour.seekTime(at); }, time); };
    // The loaded parts: asked for by the first jump into their beat, and waited for once each.
    const loaded = () => page.waitForFunction(() => { const s = window.__caseTourRender.assetState?.(); return !s || (!s.busy && !s.waiting && Object.values(s.files).every((f) => f !== 'loading')); }, null, { timeout: 60000, polling: 100 });
    const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map(({ id, start, end }) => ({ id, start, end })));
    for (const beat of beats) { await seek((beat.start + beat.end) / 2); await frames(4); await loaded(); }
    await page.waitForTimeout(300);
    const clip = () => page.evaluate(() => { const box = (s) => document.querySelector(s)?.getBoundingClientRect(), a = box('.tour-stage') || box('.case-tour'), c = box('.tour-caption'); const y = Math.max(0, a.top); return { x: 0, y, width: innerWidth, height: Math.min(innerHeight, Math.max(a.bottom, c ? c.bottom : 0)) - y }; });
    return { page, errors, beats, duration: beats.at(-1).end, seek, frames, clip, close };
  } catch (error) { await close(); throw error; }
};
if (require.main === module) (async () => {
  const { env } = process, site = await exports.serve(), browser = await exports.launch();
  try {
    for (const size of SIZES.split(',')) {
      const out = SIZES.includes(',') ? path.join(OUT, size) : OUT;
      fs.mkdirSync(out, { recursive: true });
      const { page, errors, beats, duration, seek, frames, clip, close } = await exports.open(browser, site.base, size, { project: env.PROJECT, still: Boolean(env.STILL), nofile: Boolean(env.NOFILE), raw: Boolean(env.RAW), page: env.PAGE, variant: env.VARIANT, swap: env.SWAP, query: env.QUERY && `&${env.QUERY}` });
      if (env.RAW) { await page.screenshot({ path: path.join(out, `raw_${size}.png`), scale: 'css' }); if (env.EVAL) console.log(JSON.stringify(await page.evaluate(env.EVAL))); console.log(JSON.stringify({ size, errors: [...new Set(errors)] })); await close(); continue; }
      const at = (value) => { const [id, time] = value.includes(':') ? value.split(':') : [null, value]; return id ? beats.find((beat) => beat.id === id).start + Number(time) : value === 'end' ? duration : Number(value); };
      const film = env.FILM && TIMES.split(':'), fps = film ? Number(film[2] || 30) : 0, sheet = Number(env.SHEET || 0);
      const list = film ? Array.from({ length: Math.round((at(film[1]) - at(film[0])) * fps) }, (unused, k) => at(film[0]) + k / fps)
        : sheet ? beats.filter(({ id }) => TIMES === '0' || TIMES.split(',').includes(id)).flatMap(({ start, end }) => Array.from({ length: sheet }, (unused, k) => start + (end - start) * (k + 0.5) / sheet)) : TIMES.split(',').map(at);
      const area = env.STAGE ? await clip() : undefined;
      for (const [k, time] of list.entries()) {
        await seek(time + 1e-4); await frames(film ? 2 : 4);
        const beat = beats.find(({ end }) => time < end) || beats.at(-1), file = path.join(out, film ? `f_${String(k).padStart(4, '0')}` : `f${String(k).padStart(3, '0')}_${beat.id}_${(time - beat.start).toFixed(2)}`);
        await page.screenshot(env.PNG || film ? { path: `${file}.png`, scale: env.PNG ? 'device' : 'css', clip: area } : { path: `${file}.jpg`, type: 'jpeg', quality: 93, scale: 'css', clip: area });
        if (env.EVAL) console.log(time.toFixed(2), JSON.stringify(await page.evaluate(env.EVAL)));
      }
      console.log(JSON.stringify({ size, pictures: list.length, duration, area, errors: [...new Set(errors)] }));
      await close();
    }
  } finally { await browser.close(); await site.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
