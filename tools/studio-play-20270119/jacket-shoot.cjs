// Pictures of KEEP YOUR COOL (jacket), taken from the game itself, with its clock stopped. Every picture is taken in the state it is named for, or the tool stops.
//   node jacket-shoot.cjs <folder> <width> <height> <touch 0|1> <steps, comma separated> [skill, or lever:-1..1] [seed] [scale] [query]
//   steps: start, count (the two of the countdown), go (0.3 s after Go), a number (that second of the ride), m<metres of the road>, ahead, switch, clean, frozen (the first moment of that kind), pause, resume, done, again (the countdown after a result), attract
// Needs PLAYWRIGHT_MODULE; one Chrome at a time. After every picture: draw calls, triangles, metres, what the jacket makes of it, and what is wrong with the layout.
const { bench } = require('../play-tests/browser.cjs'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [folder, w, h, touch, steps, how = '0.9', seed = '4', scale = '1', query = ''] = process.argv.slice(2), lab = await bench(), name = `${w}x${h}`; fs.mkdirSync(folder, { recursive: true });
  try {
    const page = await lab.open(`play=jacket&seed=${seed}&project=none&room=0${query}`, { width: +w, height: +h, touch: touch === '1', scale: +scale }); await page.phase(['start', 'failed']); if (await page.hooks((play) => play.phase) === 'failed') throw new Error(`it did not start: ${await page.hooks((play) => `${play.error?.stack || play.error}`)} ${page.errors}`);
    const phase = () => page.hooks((play) => play.phase), be = async (wanted) => { const is = await phase(); if (is !== wanted) throw new Error(`${is}, not ${wanted}`); };
    const run = (n, until = '() => false') => page.evaluate(`(() => { const play = window.__exp.play, end = ${until}; let i = 0; for (; i < ${n} && !end(play); i++) play.step(1 / 60, { draw: i % 2 === 0 }); play.step(1 / 60); return i; })()`);
    const settle = () => page.evaluate(() => { const look = window.__exp.play.context.parts.screens.hud; for (let i = 0; i < 300 && !look.still; i++) look.tick(1 / 60); });
    const shot = async (label, wanted) => { await be(wanted); await page.waitForTimeout(250); await page.screenshot({ path: path.join(folder, `${name}-${label}.jpg`), type: 'jpeg', quality: 92 }); console.log(label, JSON.stringify(await page.hooks((play) => { const { lens } = play.context.parts, s = play.state; return { calls: lens.calls, tris: lens.triangles, m: s?.s | 0, t: s && +s.time.toFixed(1), body: s && +s.jacket.body.toFixed(2) }; })), JSON.stringify(await page.layout())); };
    const rider = () => page.evaluate(async (how) => { const { bot } = await import('/play/20270204/ride-core.js'), play = window.__exp.play; play.manual(true); play.bot(how.startsWith('lever:') ? bot(0.95, { style: +how.slice(6) }) : +how); }, how); await rider();
    for (const step of steps.split(',')) {
      if (/^(m?\d|ahead|switch|clean|frozen)/.test(step) && await phase() !== 'running') await page.hooks((play) => (play.phase === 'paused' ? play.resume() : play.start()));
      if (step === 'start') { await settle(); await run(90); await page.waitForTimeout(500); await shot('start', 'start'); }
      else if (step === 'count' || step === 'again') { await page.hooks((play) => play.start({ countdown: true })); await run(58); await shot(step, 'countdown'); }
      else if (step === 'go') { if (await phase() !== 'countdown') await page.hooks((play) => play.start({ countdown: true })); await run(400, '(play) => play.phase === "running"'); await run(16); await shot('go', 'running'); }
      else if (step === 'pause') { await page.hooks((play) => play.pause()); await run(60); await settle(); await shot('pause', 'paused'); }
      else if (step === 'resume') { await page.hooks((play) => play.resume()); await run(400, '(play) => play.phase === "running"'); await be('running'); }
      else if (step === 'done') { if (await phase() === 'paused') await page.hooks((play) => play.resume()); await run(12000, '(play) => play.phase === "done"'); await run(180); await settle(); await run(1); await shot('done', 'done'); }
      else if (step === 'attract') { if (await phase() !== 'start') throw new Error('attract comes before a ride'); await page.hooks((play) => { play.bot(null); play.attract(); }); await run(700); await shot('attract', 'attract'); await page.hooks((play) => { play.context.act.menu(); play.step(1 / 60); }); await rider(); }
      else if (step === 'ahead' || step === 'switch' || step === 'clean' || step === 'frozen') { const words = { ahead: 'ahead', switch: 'now', clean: 'Clean switch', frozen: 'Warm up' }[step]; await run(4800, `() => document.querySelector('.rh .call')?.textContent.includes(${JSON.stringify(words)})`); await run(14); await shot(step, 'running'); }
      else if (step[0] === 'm') { await run(12000, `(play) => play.state.s >= ${+step.slice(1)}`); await shot(step, 'running'); }
      else { await run(9000, `(play) => play.state.time >= ${+step}`); await shot(`t${step.padStart(2, '0')}`, 'running'); }
    }
    console.log('errors', page.errors.slice(0, 12));
  } catch (error) { console.log('failed', error.message.slice(0, 1500)); process.exitCode = 1; } finally { await lab.close(); }
})();
