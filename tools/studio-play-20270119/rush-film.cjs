// Before and after, side by side: the same places of a race's course in two checkouts, each in its own real time from the chase camera, driven by the game's own bot.
// PLAYWRIGHT_MODULE=... FFMPEG=... node rush-film.cjs <out.mp4> <old checkout> <new checkout> <game> <from,from,...> [seconds] [desk|phone]     from: metres along the course where a stretch begins, or shares of the lap (below 1), for a course that is drawn larger in one of the two
const path = require('node:path'), fs = require('node:fs'), { spawn, spawnSync } = require('node:child_process'), [out, before, after, game, froms, seconds = '4', size = 'desk'] = process.argv.slice(2), FFMPEG = process.env.FFMPEG || 'ffmpeg', FPS = 60, places = froms.split(',').map(Number), many = Math.round(+seconds * FPS);
const view = size === 'phone' ? { width: 390, height: 844, touch: true, scale: 2 } : { width: 1440, height: 900 }, halves = [];
async function half(root, file) {
  const { bench } = require(path.join(root, 'tools/play-tests/browser.cjs')), lab = await bench(), page = await lab.open(`play=${game}&seed=3&project=none&room=0`, view), log = [];
  try {
    await page.phase('start'); await page.settled(); await page.evaluate(() => { const clocks = new Map(); window.__css = (ms) => { for (const a of document.getAnimations()) { if (!clocks.has(a)) { clocks.set(a, a.currentTime || 0); a.pause(); } const t = clocks.get(a) + ms, end = a.effect.getComputedTiming().endTime; clocks.set(a, t); if (t >= end && end !== Infinity) a.finish(); else a.currentTime = t; } }; const p = window.__exp.play; p.manual(true); p.start({ countdown: false }); p.bot(1); });
    const cdp = await page.context().newCDPSession(page), ffmpeg = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (const from of places) {
      await page.evaluate((from) => { const p = window.__exp.play; if (from < 1) from *= p.state.length; const way = () => p.state.distance ?? p.state.s ?? 0; for (let i = 0; i < 9000 && way() < from - 22 && !p.state?.done; i++) { p.step(1 / 60, { draw: i % 10 === 0 }); window.__css(1000 / 60); } for (let i = 0; i < 300 && way() < from; i++) { p.step(1 / 60); window.__css(1000 / 60); } }, from);
      for (let i = 0; i < many; i++) { const kmh = await page.evaluate(() => { const p = window.__exp.play; p.step(1 / 60); window.__css(1000 / 60); return 3.6 * (p.state.car?.speed ?? 0); }); if (i % 60 === 0) log.push(kmh.toFixed(0)); const picture = view.scale ? await page.screenshot({ type: 'jpeg', quality: 94, animations: 'allow' }) : Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94 })).data, 'base64'); if (!ffmpeg.stdin.write(picture)) await new Promise((go) => ffmpeg.stdin.once('drain', go)); }
    }
    ffmpeg.stdin.end(); await new Promise((go) => ffmpeg.on('close', go)); console.log(root, 'km/h every second', log.join(' '), 'errors', page.errors);
  } finally { await lab.close(); }
}
(async () => {
  const stem = out.replace(/\.mp4$/, ''); for (const [k, root] of [after, before].entries()) { const file = `${stem}.part${k}.mp4`; halves[k] = file; if (!process.env.KEEP || !fs.existsSync(file)) await half(root, file); }
  const w = size === 'phone' ? 480 : 960, h = Math.round(w * view.height / view.width / 2) * 2, font = "fontfile='C\\:/Windows/Fonts/segoeuib.ttf'", word = (text, x) => `drawtext=${font}:text='${text}':fontcolor=white:fontsize=34:x=${x}:y=14`, last = `${stem}.whole.mp4`;
  const made = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', halves[1], '-i', halves[0], '-filter_complex', `[0]scale=${w - 4}:-2,pad=${w}:${h + 64}:0:64:0x15181c,${word(process.env.LEFT || 'Before', 24)}[a];[1]scale=${w - 4}:-2,pad=${w}:${h + 64}:4:64:0x15181c,${word(process.env.RIGHT || 'New', 28)}[b];[a][b]hstack`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', last], { stdio: 'inherit' }); if (made.status) throw new Error('ffmpeg');
  fs.renameSync(last, out); if (!process.env.KEEP) for (const f of halves) fs.unlinkSync(f); console.log('made', out);
})().catch((error) => { console.error(error); process.exit(1); });
