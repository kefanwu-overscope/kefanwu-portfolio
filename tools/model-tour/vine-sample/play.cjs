'use strict';
// The vine robot's new tour played, not sought: every frame's time from the first beat to the end, and seeks forward and back compared.
//   node tools/model-tour/vine-sample/play.cjs <WxH[xDPR]> [out.json]       a visitor's first play, from a fresh page: the longest frames, beat by beat
//   BACK=<step> node tools/model-tour/vine-sample/play.cjs <WxH[xDPR]>      every <step> seconds is visited in order, then in a jumble, and the two
//                                                                          pictures of each are compared (what differs by more than two levels is counted)
// Needs PLAYWRIGHT_MODULE and an installed Chrome.
const fs = require('fs'), crypto = require('crypto'), { serve } = require('./serve.cjs'), { open } = require('./shoot.cjs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const [SIZE = '1486x750', OUT] = process.argv.slice(2);
async function played() {
  const site = await serve(), [width, height, scale = 1] = SIZE.split('x').map(Number), errors = [];
  const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
  try {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: width < 700, hasTouch: width < 700 }), page = await context.newPage();
    page.on('pageerror', (e) => errors.push(`pageerror ${String(e.stack || e).slice(0, 600)}`)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 600)); });
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    await page.addInitScript(() => { const log = window.__frames = []; let last = 0; const step = (now) => { const tour = window.__caseTour?.getState?.(); if (tour?.playing) log.push([now - last, tour.t]); last = now; requestAnimationFrame(step); }; requestAnimationFrame(step); });
    await page.goto(`${site.base}/case-study.html?project=vineRobot`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => window.__caseTour?.getState().ready, null, { timeout: 90000, polling: 50 });
    await page.evaluate(() => { const s = document.querySelector('.case-tour').getBoundingClientRect(), bar = document.querySelector('header')?.getBoundingClientRect().height || 0; window.scrollTo({ top: Math.max(0, s.top + scrollY - bar), behavior: 'instant' }); });
    const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map(({ id, start, end }) => ({ id, start, end }))), long = beats.at(-1).end;
    await page.waitForFunction((end) => { const s = window.__caseTour.getState(); return s.ended || s.t >= end - 0.01; }, long, { timeout: (long + 90) * 1000, polling: 250 });
    const frames = await page.evaluate(() => window.__frames), sorted = frames.map(([ms]) => ms).sort((a, b) => a - b), at = (q) => +sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))].toFixed(1);
    const by = beats.map(({ id, start, end }) => { const own = frames.filter(([, t]) => t >= start && t < end).sort((a, b) => b[0] - a[0]); return { id, frames: own.length, longest: own.slice(0, 3).map(([ms, t]) => [+ms.toFixed(1), +(t - start).toFixed(2)]), over50: own.filter(([ms]) => ms > 50).length }; });
    const result = { size: SIZE, seconds: long, frames: frames.length, median: at(0.5), p95: at(0.95), p99: at(0.99), longest: at(1), over50: frames.filter(([ms]) => ms > 50).length, beats: by, errors: [...new Set(errors)] };
    if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
    console.log(JSON.stringify(result));
  } finally { await browser.close(); await site.close(); }
}
async function back() {
  const { page, errors, duration, seek, frames, close } = await open(SIZE), step = Number(process.env.BACK);
  try {
    await page.addStyleTag({ content: '.case-tour * { visibility: hidden !important; } .case-tour canvas { visibility: visible !important; }' });
    const times = Array.from({ length: Math.floor(duration / step) + 1 }, (unused, k) => k * step), shot = async (t) => { await seek(t + 1e-4); await frames(4); const picture = await page.locator('.case-tour canvas').first().screenshot(); return { picture, sum: crypto.createHash('sha1').update(picture).digest('hex') }; };
    const first = [], again = [], jumble = (k) => (k * 0.618034 + 0.37) % 1; for (const t of times) first.push(await shot(t));
    for (const k of times.map((unused, i) => i).sort((a, b) => jumble(a) - jumble(b))) again[k] = await shot(times[k]);
    const differ = times.map((t, k) => k).filter((k) => first[k].sum !== again[k].sum), apart = [];
    for (const k of differ) apart.push([times[k], ...await page.evaluate(async ([a, b]) => { const pixels = async (b64) => { const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob()), c = new OffscreenCanvas(image.width, image.height).getContext('2d'); c.drawImage(image, 0, 0); return c.getImageData(0, 0, image.width, image.height).data; };
      const A = await pixels(a), B = await pixels(b); let most = 0, over = 0; for (let i = 0; i < A.length; i += 4) { const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); most = Math.max(most, d); over += d > 2; } return [most, over]; }, [first[k], again[k]].map(({ picture }) => picture.toString('base64')))]);
    const worst = apart.sort((a, b) => b[2] - a[2]).slice(0, 8);
    console.log(JSON.stringify({ size: SIZE, times: times.length, sameToTheBit: times.length - differ.length, worst: worst.map(([t, levels, pixels]) => ({ t: +t.toFixed(2), levels, pixelsOverTwoLevels: pixels })), errors: [...new Set(errors)].filter((e) => !/X4122/.test(e)) }));
    if (worst[0]?.[2] > 20) process.exitCode = 1;
  } finally { await close(); }
}
(process.env.BACK ? back() : played()).catch((error) => { console.error(error); process.exitCode = 1; });
