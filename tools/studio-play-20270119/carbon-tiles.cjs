// The two small pictures on Beat the Cure's start screen, taken out of the game itself: the cup just mixed, and the cup when the resin has turned and draws threads.
//   node tools/studio-play-20270119/carbon-tiles.cjs      writes assets/play/20270119/carbonSeat/resin-<mode>.webp      (PLAYWRIGHT_MODULE, FFMPEG and TMP set)
const { bench } = require('../play-tests/browser.cjs'), { execFileSync } = require('node:child_process'), path = require('node:path'), fs = require('node:fs'), os = require('node:os');
const OUT = path.join(__dirname, '../../assets/play/20270119/carbonSeat'), CLIP = { x: 838, y: 352, width: 264, height: 156 };
(async () => {
  const lab = await bench();
  try {
    for (const [mode, age, later] of [['slow', 0.03, 18], ['fast', 0.48, 20]]) { // (the first dip after this age, and so many pictures more: the brush has just left)
      const page = await lab.open(`play=carbonSeat&room=0&project=none&seed=7&mode=${mode}`, { scale: 4 }); await page.phase('start'); await page.settled();
      await page.evaluate(async ([age, later]) => {
        const { person, PEOPLE } = await import('/tools/play-tests/carbon-players.mjs'), core = await import('/play/20270119/carbon-core.js'), p = window.__exp.play; p.manual(true); p.bot(person(core, PEOPLE.practised)); p.start({ countdown: false });
        for (let was = 9, dips = 0, n = 0; n < 3600; n++) { p.step(1 / 60); const { load } = p.state.brush; if (load > was + 1e-6) dips++; else if (dips > 6 && p.state.pot.age >= age) break; else dips = 0; was = load; } for (let n = 0; n < later; n++) p.step(1 / 60);
      }, [age, later]);
      const shot = path.join(os.tmpdir(), `resin-${mode}.png`), to = path.join(OUT, `resin-${mode}.webp`); await page.screenshot({ path: shot, clip: CLIP }); execFileSync(process.env.FFMPEG, ['-v', 'error', '-y', '-i', shot, '-vf', 'scale=640:-2:flags=lanczos', '-quality', '80', to]); fs.rmSync(shot); console.log(to, fs.statSync(to).size); await page.context().close();
    }
  } finally { await lab.close(); }
})();
