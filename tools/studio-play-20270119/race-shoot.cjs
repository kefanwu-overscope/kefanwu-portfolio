// Pictures of a racing game (steering, brakeSim, drive) at the moments that matter, on the bench, in one headless Chrome.
//   PLAYWRIGHT_MODULE=... node race-shoot.cjs <play> <folder> <1440x900[@2]> <moment> [moment ...]        TMP and TEMP decide where Chrome keeps its profile
// Moments: start, count, go (0.4 s of the count left), 12.5 (seconds of the run, played by the game's own bot), pause, result (3 s after the end), first (as result, with no best kept).
// SKILL=0.8 how well it drives; MORE='&mode=mk7' more words for the address; STILL=1 with reduced motion; LOW=1 as on a phone. Prints triangles, calls and what the layout says is wrong.
const path = require('node:path'), fs = require('node:fs'), { bench } = require('../play-tests/browser.cjs');
const [play, out, size = '1440x900', ...moments] = process.argv.slice(2), [, w, h, scale] = /^(\d+)x(\d+)(?:@([\d.]+))?$/.exec(size), { SKILL = '0.86', MORE = '', STILL } = process.env, touch = +w < 900; fs.mkdirSync(out, { recursive: true });
(async () => {
  const lab = await bench(), page = await lab.open(`play=${play}&seed=7&project=none&room=0${MORE}`, { width: +w, height: +h, touch, scale: +(scale || 1), still: !!STILL }); let at = -1;
  const still_ = () => (play === 'drive' ? page.waitForTimeout(1200) : page.settled()); // (FULL THROTTLE brings its own interface: the frame has nothing to settle)
  try {
    await page.phase(['start', 'failed']); if (await page.evaluate(() => window.__exp.play.phase) === 'failed') { console.log(page.errors, await page.evaluate(() => String(window.__exp.play.error?.stack || window.__exp.play.error))); return; } await still_();
    const run = async (to) => { if (at < 0 || to < at) { await page.hooks((p, skill) => { p.manual(true); p.start({ countdown: false }); p.bot(skill); }, +SKILL); at = 0; } await page.hooks((p, dt) => { for (let i = 0; i < Math.round(dt * 60); i++) p.step(1 / 60, { draw: i % 4 === 0 || i > dt * 60 - 40 }); }, to - at); at = to; };
    for (const name of moments) {
      if (name === 'start') { /* as it opened */ } else if (name === 'count' || name === 'go') { await page.hooks((p, dt) => { p.manual(true); p.start({ countdown: true }); for (let i = 0; i < dt * 60; i++) p.step(1 / 60); }, name === 'go' ? 2.6 : 1.0); at = -1; }
      else if (name === 'pause') { await page.hooks((p) => { p.manual(false); p.pause?.(); }); await page.waitForTimeout(900); }
      else if (name === 'result' || name === 'first') { if (name === 'first') await page.hooks((p) => p.best(null)); await run(0); await page.hooks((p) => { for (let i = 0; i < 60 * 240 && p.phase !== 'done'; i++) p.step(1 / 60, { draw: i % 8 === 0 }); for (let i = 0; i < 190; i++) p.step(1 / 60, { draw: i > 20 }); }); at = -1; }
      else await run(+name);
      await still_(); await page.screenshot({ path: path.join(out, `${play}-${name}-${w}x${h}.jpg`), quality: 90, type: 'jpeg' });
      console.log(name, await page.hooks((p) => { const i = p.context.renderer.info.render; return `${i.triangles} triangles, ${i.calls} calls, ${p.phase}`; }), (await page.layout()).join('; '));
    }
    if (page.errors.length) console.log('errors', page.errors.slice(0, 5));
  } finally { await lab.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
