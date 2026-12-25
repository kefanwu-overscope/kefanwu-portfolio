'use strict';
// The carbon seat's tour played, not sought, from a fresh page as a visitor gets it: the time of every frame, beat by beat, when the tour's own files
// came, and what the page fetched up to the moment the tour plays, and in all.
//   node tools/model-tour/carbon-tour/play.cjs <WxH[xDPR]> [out.json]
// PROJECT (default carbonSeat), PAGE (default case-study.html), ROOT: another copy of the site. SHOTS=<dir>: a picture every EVERY (default 5) seconds
// of the played tour (they cost frames: not in a run that measures). Needs PLAYWRIGHT_MODULE and an installed Chrome.
const fs = require('fs'), path = require('path'), { serve, launch } = require('./shoot.cjs');
const [SIZE = '1486x750', OUT] = process.argv.slice(2), { PROJECT = 'carbonSeat', PAGE = 'case-study.html', SHOTS, EVERY = '5' } = process.env;
(async () => {
  const site = await serve(), [width, height, scale = 1] = SIZE.split('x').map(Number), errors = [], got = [], browser = await launch();
  try {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: width < 700, hasTouch: width < 700 }), page = await context.newPage(), began = Date.now();
    page.on('pageerror', (e) => errors.push(`pageerror ${String(e.stack || e).slice(0, 600)}`)); page.on('console', (m) => { if (m.type() === 'error' || /case-tour|Model tour/.test(m.text())) errors.push(m.text().slice(0, 600)); });
    page.on('response', async (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); const body = await r.body().catch(() => null); got.push({ url: new URL(r.url()).pathname, bytes: body?.length || 0, at: Date.now() - began }); });
    await page.addInitScript(() => {
      const log = window.__frames = [], tasks = window.__tasks = []; let last = 0;
      new PerformanceObserver((list) => { for (const e of list.getEntries()) tasks.push([e.startTime, e.duration]); }).observe({ entryTypes: ['longtask'] });
      const step = (now) => { const tour = window.__caseTour?.getState?.(); if (tour?.playing) { log.push([now - last, tour.t, now]); window.__first ??= now; } last = now; requestAnimationFrame(step); }; requestAnimationFrame(step);
    });
    await page.goto(`${site.base}/${PAGE}?project=${PROJECT}`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => window.__caseTour?.getState().ready, null, { timeout: 90000, polling: 50 });
    await page.evaluate(() => { const s = document.querySelector('.case-tour').getBoundingClientRect(), bar = document.querySelector('header')?.getBoundingClientRect().height || 0; window.scrollTo({ top: Math.max(0, s.top + scrollY - bar), behavior: 'instant' }); });
    const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map(({ id, start, end }) => ({ id, start, end }))), long = beats.at(-1).end;
    const over = (end) => page.evaluate((e) => { const s = window.__caseTour.getState(); return s.ended || s.t >= e - 0.01; }, end);
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); for (let at = 0; at < long; at += Number(EVERY)) { await page.waitForFunction((t) => window.__caseTour.getState().t >= t || window.__caseTour.getState().ended, at, { timeout: 60000, polling: 30 }); await page.screenshot({ path: path.join(SHOTS, `p${String(at).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 88 }); } }
    while (!(await over(long))) await page.waitForTimeout(400);
    await page.waitForTimeout(400);
    const { frames, tasks, first, state } = await page.evaluate(() => ({ frames: window.__frames, tasks: window.__tasks, first: window.__first, state: window.__caseTour.getState() }));
    const sorted = frames.map(([ms]) => ms).sort((a, b) => a - b), at = (q) => +sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))].toFixed(1);
    const by = beats.map(({ id, start, end }) => { const own = frames.filter(([, t]) => t >= start && t < end).sort((a, b) => b[0] - a[0]); return { id, frames: own.length, longest: own.slice(0, 3).map(([ms, t]) => [+ms.toFixed(1), +(t - start).toFixed(2)]), over50: own.filter(([ms]) => ms > 50).length }; });
    const sum = (list) => list.reduce((total, { bytes }) => total + bytes, 0), own = got.filter(({ url }) => /model-tour|studio-motion|carbonSeat/.test(url));
    const result = { size: SIZE, seconds: long, ended: state.ended, wall: +((frames.at(-1)[2] - frames[0][2]) / 1000).toFixed(2), frames: frames.length, median: at(0.5), p95: at(0.95), p99: at(0.99), longest: at(1), over50: frames.filter(([ms]) => ms > 50).length,
      longTasks: tasks.filter(([t]) => t > first).length, beats: by, playingMs: Math.round(first), bytesAsStored: { all: sum(got), toPlaying: sum(got.filter(({ at: t }) => t <= first)), tour: sum(own) }, own: own.map(({ url, bytes, at: t }) => `${url} ${bytes} ${t}`), errors: [...new Set(errors)] };
    if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
    console.log(JSON.stringify({ ...result, own: undefined, beats: by.map((b) => `${b.id} ${b.frames} ${b.longest.map(([ms, t]) => `${ms}@${t}`).join(' ')}`) }));
  } finally { await browser.close(); await site.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
