'use strict';
// Pictures of the vine robot's new tour in the real page (serve.cjs, headless Chrome), by seeking the tour's own clock:
//   node tools/model-tour/vine-sample/shoot.cjs <out dir> <WxH[xDPR]> <times>
// times: seconds of the tour, or beat:seconds, comma separated; or from:to:fps with FILM=1 (every picture of a stretch, "end" for the
// tour's end). STAGE=1: the stage and its words only. PNG=1: device pixels, PNG. PAGE: the page (default case-study.html).
// EVAL: an expression to print from the page after each picture. STILL=1: a visitor who asked for less motion. NOFILE=1: the
// machine's file never comes. FRESH=1: a page that has been nowhere yet, as a visitor's is (else every beat has been looked at once before the
// first picture; what goes wrong only on the way through does not show then). Needs PLAYWRIGHT_MODULE and an installed Chrome.
const fs = require('fs'), path = require('path'), { serve } = require('./serve.cjs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const [OUT, SIZE = '1486x750', TIMES = '0'] = process.argv.slice(2);
exports.open = async (size, { still = false, nofile = false, page: name = 'case-study.html', query = '', fresh = false } = {}) => {
  const site = await serve(), [width, height, scale = 1] = size.split('x').map(Number), errors = [];
  const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
  const close = async () => { await browser.close(); await site.close(); };
  try {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: width < 700, hasTouch: width < 700, reducedMotion: still ? 'reduce' : 'no-preference' }), page = await context.newPage();
    page.on('pageerror', (e) => errors.push(`pageerror ${String(e.stack || e).slice(0, 600)}`));
    page.on('console', (m) => { if (m.type() === 'error' || /case-tour|Model tour|THREE/.test(m.text())) errors.push(`${m.type()} ${m.text().slice(0, 1500)}`); });
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    page.on('requestfailed', (r) => { if (!nofile) errors.push(`failed ${r.url()} ${r.failure()?.errorText}`); });
    if (nofile) await page.route('**/*.glb.gz', (route) => route.abort());
    await page.goto(`${site.base}/${name}?project=vineRobot${query}`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred, null, { timeout: 90000, polling: 100 })
      .catch(async (error) => { console.log(JSON.stringify({ errors, state: await page.evaluate(() => ({ tour: window.__caseTour?.getState?.(), render: window.__caseTourRender?.getState?.() })) }, null, 1)); throw error; });
    await page.evaluate(() => { window.__caseTour.pause?.(); const s = document.querySelector('.case-tour').getBoundingClientRect(), bar = document.querySelector('header')?.getBoundingClientRect().height || 0; window.scrollTo({ top: Math.max(0, s.top + scrollY - bar), behavior: 'instant' }); });
    const frames = (n) => page.evaluate((count) => new Promise((done) => { let k = 0; const step = () => (++k >= count ? done() : requestAnimationFrame(step)); requestAnimationFrame(step); }), n);
    const seek = async (time) => { await page.evaluate((at) => { window.__caseTour.pause?.(); window.__caseTour.seekTime(at); }, time); };
    // The loaded parts: asked for by the first jump into their beat, and waited for once each.
    const loaded = () => page.waitForFunction(() => { const s = window.__caseTourRender.assetState?.(); return !s || (!s.busy && !s.waiting && Object.values(s.files).every((f) => f !== 'loading')); }, null, { timeout: 60000, polling: 100 });
    const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map(({ id, start, end }) => ({ id, start, end })));
    if (!fresh) for (const beat of beats) { await seek((beat.start + beat.end) / 2); await frames(6); await loaded(); }
    await page.waitForTimeout(400);
    const clip = async (stage = true) => (stage ? page.evaluate(() => { const box = (s) => document.querySelector(s)?.getBoundingClientRect(), a = box('.tour-stage') || box('.case-tour'), c = box('.tour-caption'); const y = Math.max(0, a.top); return { x: 0, y, width: innerWidth, height: Math.min(innerHeight, Math.max(a.bottom, c ? c.bottom : 0)) - y }; }) : undefined);
    return { page, errors, beats, duration: beats.at(-1).end, seek, frames, loaded, clip, close };
  } catch (error) { await close(); throw error; }
};
if (require.main === module) (async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { page, errors, beats, duration, seek, frames, loaded, clip, close } = await exports.open(SIZE, { still: Boolean(process.env.STILL), nofile: Boolean(process.env.NOFILE), page: process.env.PAGE, fresh: Boolean(process.env.FRESH) });
  try {
    const at = (value) => { const [id, time] = value.includes(':') ? value.split(':') : [null, value]; return id ? beats.find((beat) => beat.id === id).start + Number(time) : value === 'end' ? duration : Number(value); };
    const film = process.env.FILM && TIMES.split(':'), fps = film ? Number(film[2] || 30) : 0;
    const list = film ? Array.from({ length: Math.round((at(film[1]) - at(film[0])) * fps) }, (unused, k) => at(film[0]) + k / fps) : TIMES.split(',').map(at);
    const area = process.env.STAGE ? await clip() : undefined;
    for (const [k, time] of list.entries()) {
      await seek(time + 1e-4); await frames(film ? 2 : 4); if (process.env.FRESH && k % 30 === 0) await loaded();
      const file = path.join(OUT, film ? `f_${String(k).padStart(4, '0')}` : `f${String(k).padStart(3, '0')}_${time.toFixed(2)}`);
      await page.screenshot(process.env.PNG || film ? { path: `${file}.png`, scale: process.env.PNG ? 'device' : 'css', clip: area } : { path: `${file}.jpg`, type: 'jpeg', quality: 93, scale: 'css', clip: area });
      if (process.env.EVAL) console.log(time.toFixed(2), JSON.stringify(await page.evaluate(process.env.EVAL)));
    }
    console.log(JSON.stringify({ size: SIZE, pictures: list.length, duration, area, errors: [...new Set(errors)] }));
  } finally { await close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
