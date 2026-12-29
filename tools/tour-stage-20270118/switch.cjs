// The shade's own switch-off, in a browser made too slow for it: the tour plays, the processor is slowed down after two seconds, and the
// shade's strength is written down picture by picture.
//   node switch.cjs <root> <key> <cpu slowdown> [from=<seconds>]
const path = require('path'), { serve, chrome } = require('./serve.cjs');
(async () => {
  const [root, key, slow, ...rest] = process.argv.slice(2), from = Number(rest.find((word) => word.startsWith('from='))?.slice(5) || 2);
  const site = await serve(path.resolve(root)), browser = await chrome(), page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(`${site.url}/case-study.html?project=${key}`);
  await page.waitForFunction(() => window.__caseTour?.timeline && window.__caseTourRender?.getState().frames.renders > 0, null, { timeout: 90000 });
  await page.evaluate(() => window.__caseTour.pause());
  await page.waitForFunction(() => !window.__caseTourRender.getState().deferred, null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(2000);
  const client = await page.context().newCDPSession(page);
  await page.evaluate((t) => { window.__caseTour.seekTime(t); window.__caseTour.play(); window.__log = []; let drawn = -1; const look = (now) => { const { occlusion } = window.__caseTourRender.stageState(), { renders } = window.__caseTourRender.getState().frames; if (renders !== drawn) { drawn = renders; window.__log.push([now, occlusion.amount, occlusion.watch.off, occlusion.drawn]); } requestAnimationFrame(look); }; requestAnimationFrame(look); }, from);
  await page.waitForTimeout(2000);
  await client.send('Emulation.setCPUThrottlingRate', { rate: Number(slow) });
  await page.waitForTimeout(6000);
  await client.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await page.waitForTimeout(1500);
  const log = await page.evaluate(() => window.__log), off = log.findIndex((row) => row[2]);
  const waits = log.slice(1).map((row, i) => Math.round(row[0] - log[i][0]));
  if (off < 0) console.log(key, `cpu/${slow}: never switched off; ${log.length} pictures, the longest waits ${[...waits].sort((a, b) => b - a).slice(0, 30).join(' ')} ms; watch ${JSON.stringify(await page.evaluate(() => window.__caseTourRender.stageState().occlusion.watch))}, amount ${log.at(-1)[1]}`);
  else {
    const tail = log.slice(Math.max(1, off - 1)), steps = tail.slice(1).map((row, i) => tail[i][1] - row[1]), gone = log.findIndex((row, i) => i > off && row[1] === 0);
    console.log(key, `cpu/${slow}: off after ${off} pictures; strength ${log.slice(off - 1, gone + 1).map((row) => row[1].toFixed(2)).join(' ')}; ${gone < 0 ? 'NOT gone' : `gone in ${((log[gone][0] - log[off][0]) / 1000).toFixed(2)} s`}; largest step ${Math.max(...steps).toFixed(3)}; drawn again after: ${gone < 0 ? '-' : log.at(-1)[3] - log[gone][3]}; stays off when fast again: ${log.at(-1)[1] === 0}`);
  }
  await browser.close(); site.close();
})().catch((error) => { console.error(error); process.exit(1); });
