// A phone on its side with the browser's own bars: Safari leaves some 340 of an iPhone's 390 pixels, 325 of a small one's 375; 568x320 is the smallest phone. No word cut, covered or on another, no target covered (its lines "only … of the picture is free" count the largest empty rectangle and are left out: looked at, the game stands free between the controls):
// the start screen, a moment of play, the pause and (where a game ends by itself) the result.      node tools/play-tests/low-browser.cjs [key or 667x325 ...]      (PLAYWRIGHT_MODULE set)
const { bench } = require('./browser.cjs'), assert = require('node:assert/strict'), given = process.argv.slice(2).filter((one) => !/^\d+x\d+$/.test(one)), sizes = process.argv.slice(2).filter((one) => /^\d+x\d+$/.test(one)).map((one) => one.split('x').map(Number));
const GAMES = ['drive', 'steering', 'brakeSim', 'lineFollower', 'javelin', 'jacket', 'vineRobot', 'materialTest', 'scanner', 'weld', 'carbonSeat', 'telecaster', 'education'], OPEN = ['carbonSeat', 'telecaster', 'education']; // (OPEN: end only by what one does. Pool and snooker draw their own interface: pool-browser.cjs)
(async () => {
  const lab = await bench(), bad = [];
  try {
    for (const [width, height] of sizes.length ? sizes : [[844, 340], [812, 325], [667, 325], [568, 320]]) for (const key of given.length ? given : GAMES) {
      const page = await lab.open(`play=${key}&project=none&room=0&seed=7`, { width, height, touch: true, scale: 1 }), found = [], look = async (what) => { await page.waitForTimeout(what === 'start' ? 2800 : 1400); /* (the tiles slide in) */ for (const one of await page.layout()) if (!/^only /.test(one)) found.push(`${what}: ${one}`); };
      await page.phase('start'); await look('start'); await page.evaluate(() => { window.__exp.play.start({ countdown: false }); }); await page.phase('running'); await page.waitForTimeout(1500); await look('playing');
      await page.hooks((p) => p.pause()); await page.phase('paused'); await look('pause'); await page.hooks((p) => p.resume({ countdown: false })); await page.phase('running');
      if (!OPEN.includes(key)) { await page.evaluate(() => { const p = window.__exp.play; p.manual(true); if (p.key === 'weld') p.bot(1); /* (its scraps never end by themselves) */ for (let i = 0; i < 60 * 420 && p.phase !== 'done'; i++) p.step(1 / 60, { draw: false }); for (let i = 0; i < 300; i++) p.step(1 / 60, { draw: i % 60 === 0 }); p.manual(false); }); await page.phase('done'); await page.waitForTimeout(2200); await look('result'); }
      assert.deepEqual(page.errors, []); console.log(`${found.length ? 'FAIL' : 'ok  '} ${width}x${height} ${key}${found.length ? `: ${found.join('; ')}` : ''}`); bad.push(...found); await page.context().close();
    }
  } finally { await lab.close(); }
  if (bad.length) process.exitCode = 1;
})().catch((error) => { console.error(error); process.exitCode = 1; });
