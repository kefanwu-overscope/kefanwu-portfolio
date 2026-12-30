// How fast KEEP YOUR COOL draws, in real time, ridden by the bot, sampled over one ride. Needs PLAYWRIGHT_MODULE. (What else runs on the computer counts too.)
//   node jacket-speed.cjs <width> <height> <touch 0|1> <slowdown of the processor> [seconds] [scale]
const { bench } = require('../play-tests/browser.cjs');
(async () => { const [w, h, touch, slow, seconds = '40', scale = '1'] = process.argv.slice(2), lab = await bench(); try {
  const began = Date.now(), page = await lab.open(`play=jacket&seed=4&project=none&room=0${touch === '1' ? '&low=1' : ''}`, { width: +w, height: +h, touch: touch === '1', scale: +scale }); await page.phase(['start', 'failed']); console.log(`${w}x${h} at ${scale}, processor ${slow}x slower; start screen after ${((Date.now() - began) / 1000).toFixed(1)} s`);
  if (+slow > 1) { const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: +slow }); }
  await page.hooks((play) => { play.bot(0.9); return play.start({ countdown: false }); }); await page.waitForTimeout(1500); await page.hooks((play) => play.resetFrames());
  const seen = []; for (let t = 0; t < +seconds; t += 4) { await page.waitForTimeout(4000); seen.push(await page.hooks((play) => { const { renderer } = play.context.parts, i = renderer.info.render; return [Math.round(play.state.s), i.calls, i.triangles, +renderer.getPixelRatio().toFixed(2)]; })); }
  const frames = await page.hooks((play) => play.frames()); console.log(JSON.stringify(frames)); console.log(`about ${(1000 / frames.p50).toFixed(0)} pictures a second in the middle, ${(1000 / frames.p95).toFixed(0)} in the slowest twentieth`); console.log('metres, calls, triangles, pixel ratio:', JSON.stringify(seen)); console.log(page.errors);
} finally { await lab.close(); } })();
