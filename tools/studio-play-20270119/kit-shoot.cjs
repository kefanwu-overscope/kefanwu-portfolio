// Pictures of the build at chosen moments of a bot's go, in the real frame.
//   node tools/studio-play-20270119/kit-shoot.cjs <folder> [wide|tall|both] [start,part,screw,leads,tune,whole,...]
const { bench } = require('../play-tests/browser.cjs'), fs = require('node:fs'), path = require('node:path');
const folder = process.argv[2], sizes = { wide: { width: 1440, height: 900 }, tall: { width: 390, height: 844, touch: true, scale: 2 } }, which = process.argv[3] || 'both', only = process.argv[4]?.split(',');
// a moment: a test on the state, in the page. s: state, c: rules
const MOMENTS = {
  start: null,
  part: { seed: 7, when: (s) => s.hand?.kind === 'piece' && s.hand.id === 'bridge' && Math.hypot(s.hand.at[0] - 15.6, s.hand.at[1]) < 130 && Math.hypot(s.hand.at[0] - 15.6, s.hand.at[1]) > 50 },
  screw: { seed: 7, when: (s) => s.letter === 'A' && s.screw === 3 && s.packets.A.screws[3].p > 0.8 },
  bridge: { seed: 7, when: (s) => s.letter === 'B' && s.screw === 2 && s.packets.B.screws[2].p > 0.12 && s.driving },
  height: { seed: 7, when: (s) => s.letter === '1' && s.screw === 1 && s.packets['1'].screws[1].p > 0.4 },
  leads: { seed: 7, when: (s) => s.hand?.kind === 'plug' && s.hand.id === 'rear' && s.hand.at[1] > 38 && !s.plugs.rear.socket },
  strings: { seed: 7, when: (s) => s.hand?.kind === 'string' && s.hand.id === 3 && s.end > 560 },
  tune: { seed: 7, when: (s, c) => c.work(s) === 'tune' && s.key === 3 && s.strings[3].ring > 0.4 && Math.abs(s.strings[3].cents) < 14 && s.strings[3].cents < 0 },
  whole: { seed: 7, when: (s, c) => c.work(s) === 'ready' },
};
(async () => {
  fs.mkdirSync(folder, { recursive: true }); const lab = await bench(), report = [];
  for (const [layout, size] of Object.entries(sizes)) { if (which !== 'both' && which !== layout) continue;
    const page = await lab.open('play=education&seed=7&project=none&room=0', size); await page.phase(['start', 'failed']); await page.evaluate(() => window.__exp.play.manual(true));
    for (const [name, m] of Object.entries(MOMENTS)) { if (only && !only.includes(name)) continue;
      if (m) await page.evaluate(({ when, seed }) => { const p = window.__exp.play, test = (0, eval)(`(${when})`), { core } = window.__kit; if (p.phase === 'start') p.start({ countdown: false }); const s = core.create({ seed, options: { layout: innerWidth < innerHeight * 0.9 ? 'tall' : 'wide' } }), act = core.bot(0.85, { seed, device: innerWidth < innerHeight ? 'thumb' : 'mouse' }); let n = 0; while (!test(s, core) && n++ < 40000 && !s.done) core.step(s, act(s)); window.__kit.hold(s); }, { when: m.when.toString(), seed: m.seed });
      await page.evaluate(() => window.__exp.play.step(2.5)); await page.waitForTimeout(500); await page.evaluate(() => window.__exp.play.step(1 / 60));
      const info = await page.evaluate(() => { const r = window.__exp.play.context.renderer.info.render; return { calls: r.calls, triangles: r.triangles, phase: window.__exp.play.phase }; }), faults = await page.layout(); const file = path.join(folder, `build-${name}-${size.width}x${size.height}.jpg`); await page.screenshot({ path: file, type: 'jpeg', quality: 90 }); report.push({ file, ...info, faults }); console.log(name, layout, JSON.stringify(info), faults.length ? JSON.stringify(faults).slice(0, 300) : 'layout clean');
    } if (page.errors.length) console.log('errors', page.errors.slice(0, 6)); await page.context().close(); }
  await lab.close();
})().catch((error) => { console.error(error); process.exit(1); });
