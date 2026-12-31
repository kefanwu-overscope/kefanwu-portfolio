// Pictures of the brake play at the moments that matter, on the bench, in one headless Chrome.
// PLAYWRIGHT_MODULE=... node brake-shoot.cjs <out folder> [desk|phone|<w>x<h>] [moment ...]     TMP and TEMP decide where Chrome keeps its profile
const path = require('node:path'), fs = require('node:fs'), { bench } = require('../play-tests/browser.cjs');
const [out, size = 'desk', ...only] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const SIZES = { desk: { width: 1440, height: 900 }, phone: { width: 390, height: 844, touch: true, scale: 2 } }, wh = /^(\d+)x(\d+)$/.exec(size), view = SIZES[size] || { width: +wh[1], height: +wh[2], touch: +wh[1] < 900, scale: +wh[1] < 900 ? 2 : 1 };
// who: 'good' presses on the marks, late like a person; 'none' never brakes; 'heavy' holds on
const MOMENTS = {
  start: null, count: ['good', -1.2], warm: ['good', 2.4], band: ['good', 4.4], straight: ['good', 7.6], zone: ['good', 10.0], bend: ['good', 11.2], second: ['good', 12.6], hairpin: ['good', 24.6], chicane: ['good', 46.4], finish: ['good', 51.8], result: ['good', 58],
  wide: ['none', 20.2], slide: ['none', 21.0], replay: ['none', 22.6], off: ['none', 28], word: ['drag', 8.6], smoke: ['drag', 12.6], burnt: ['drag', 20], hot: ['heavy', 17],
};
(async () => {
  const lab = await bench(), page = await lab.open(`play=brakeSim&seed=3&project=none&room=0${process.env.MORE || ''}`, view);
  try {
    await page.phase(['start', 'failed']); if (await page.evaluate(() => window.__exp.play.phase) === 'failed') { console.log(page.errors, await page.evaluate(() => String(window.__exp.play.error?.stack || window.__exp.play.error))); return; } await page.evaluate(async () => { const core = await import('/play/20270204/brake-core.js'); window.__zones = core.field().zones; }); await page.settled(); const names = only.length ? only : Object.keys(MOMENTS); let who = null, at = 0;
    for (const name of names) {
      const plan = MOMENTS[name];
      if (plan) {
        if (who !== plan[0] || at > plan[1]) { await page.hooks((play, w) => { play.manual(true); play.start({ countdown: false }); window.__who = w; const zones = play.context.zones || window.__zones; let press = false, want0 = false, wait = 0; play.bot((s) => { const z = window.__zones.find((q) => s.s >= q.from && s.s <= q.to); let want = w === 'none' ? false : !s.counting ? true : w === 'heavy' ? s.car.speed > 13 || !!z : !!z || (s.where === 'cold' && !s.next); if (want !== want0) { want0 = want; wait = 0.26; } wait -= 1 / 120; if (wait <= 0) press = want; return w === 'drag' ? { hold: true, pull: s.counting ? -0.72 : 0 } : { hold: press }; }); }, plan[0]); who = plan[0]; at = 0; }
        if (plan[1] < 0) { await page.hooks((play) => { play.start({ countdown: true }); play.step(1.0); }); who = null; at = 0; } else { await page.hooks((play, dt) => { play.step(dt); }, plan[1] - at); at = plan[1]; }
        await page.settled();
      }
      await page.screenshot({ path: path.join(out, `${name}-${size}.png`) }); const tell = await page.hooks((play) => { const s = play.state; return `${play.context?.renderer.info.render.triangles} triangles, ${play.phase} t ${s?.time?.toFixed(1)} s ${s?.s?.toFixed(0)} v ${s?.car?.speed?.toFixed(1)} heat ${s?.heat?.toFixed(0)} ${s?.where} score ${s?.score} ${s?.grades} ${s?.ended || ''} | ${play.display?.word || JSON.stringify(play.display)}`; }); console.log(name, tell); const wrong = await page.layout(); if (wrong.length) console.log('  layout:', wrong.join('; '));
    }
    console.log('errors', page.errors.slice(0, 6)); console.log('info', await page.evaluate(() => { const i = window.__exp.play.context?.renderer.info; return JSON.stringify([i?.render.triangles, i?.render.calls, i?.memory]); }));
  } finally { await lab.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
