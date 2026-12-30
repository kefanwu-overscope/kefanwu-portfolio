// Pictures of STRAIGHT UP, flown by the bot, state after state. Needs PLAYWRIGHT_MODULE; one Chrome at a time. Every picture is taken in the state it is named for, or the tool stops.
//   node jet-shoot.cjs <folder> <width> <height> <touch 0|1> <steps, comma separated> [skill] [seed] [scale]
//   steps: start, count (the two of the countdown), go (0.3 s after Go), a place in metres, t<seconds of the race>, up and over (the first moment the hint says so), pause, resume, done, again (the countdown after a result), attract
const { bench } = require('../play-tests/browser.cjs'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [folder, w, h, touch, steps, skill = '0.9', seed = '2', scale = '1'] = process.argv.slice(2), lab = await bench(), name = `${w}x${h}`; fs.mkdirSync(folder, { recursive: true });
  try {
    const page = await lab.open(`play=javelin&seed=${seed}&project=none`, { width: +w, height: +h, touch: touch === '1', scale: +scale }); await page.phase(['start', 'failed']);
    const phase = () => page.hooks((play) => play.phase), be = async (wanted) => { const is = await phase(); if (is !== wanted) throw new Error(`${is}, not ${wanted}`); };
    // so many pictures of a sixtieth, without waiting for the clock; `until` ends them sooner
    const run = (n, until = '() => false') => page.evaluate(`(() => { const play = window.__exp.play, end = ${until}; let i = 0; for (; i < ${n} && !end(play); i++) play.step(1 / 60, { draw: false }); play.step(1 / 60); return i; })()`);
    const settle = () => page.evaluate(() => { const look = window.__jet.face.face; for (let i = 0; i < 240 && !look.still; i++) look.tick(1 / 60); });
    const shot = async (label, wanted) => { await be(wanted); await page.waitForTimeout(120); await page.screenshot({ path: path.join(folder, `${name}-${label}.jpg`), type: 'jpeg', quality: 90 }); console.log(label, JSON.stringify(await page.hooks((play) => { const one = play.state?.flyers[0], i = play.context.renderer.info.render; return one && { s: +one.s.toFixed(1), v: +one.v.toFixed(1), t: +play.state.time.toFixed(1), gate: one.gate, place: one.place, calls: i.calls, tris: i.triangles }; })), JSON.stringify(await page.layout())); };
    await page.hooks((play, k) => { play.manual(true); play.bot(k); }, +skill);
    for (const step of steps.split(',')) {
      if (/^(t?\d|up|over)/.test(step) && await phase() !== 'running') await page.hooks((play) => (play.phase === 'paused' ? play.resume() : play.start()));
      if (step === 'start') { await settle(); await run(2); await page.waitForTimeout(400); await shot('start', 'start'); }
      else if (step === 'count' || step === 'again') { await page.hooks((play) => play.start({ countdown: true })); await run(step === 'again' ? 12 : 58); await shot(step, 'countdown'); }
      else if (step === 'go') { if (await phase() !== 'countdown') await page.hooks((play) => play.start({ countdown: true })); await run(400, '(play) => play.phase === "running"'); await run(18); await shot('go', 'running'); }
      else if (step === 'pause') { await page.hooks((play) => play.pause()); await run(60); await settle(); await shot('pause', 'paused'); }
      else if (step === 'resume') { await page.hooks((play) => play.resume()); await run(400, '(play) => play.phase === "running"'); await be('running'); }
      else if (step === 'done') { if (await phase() === 'paused') { await page.hooks((play) => play.resume()); await run(400, '(play) => play.phase === "running"'); } await run(12000, '(play) => play.phase === "done"'); await run(60); await settle(); await run(1); await shot('done', 'done'); }
      else if (step === 'attract') { await page.hooks((play) => { play.attract(); }); await run(900); await shot('attract', 'attract'); }
      else if (step === 'up' || step === 'over') { await run(4000, `() => document.querySelector('.hint.is-on${step === 'over' ? '.is-over' : ':not(.is-over):not(.is-pad)'}')`); await run(8); await shot(step, 'running'); }
      else if (step[0] === 't') { await run(9000, `(play) => play.state.time >= ${+step.slice(1)}`); await shot(step, 'running'); }
      else { await run(9000, `(play) => play.state.flyers[0].s >= ${+step}`); await shot(`s${step.padStart(4, '0')}`, 'running'); }
    }
    console.log('errors', page.errors.slice(0, 12));
  } catch (error) { console.log('failed', error.message.slice(0, 1500)); } finally { await lab.close(); }
})();
