// The strangers of drive-keys.mjs in the real page, at the real pace, with real key events: the arcade's own page, the start screen, Enter, the lamps, three laps, the result.
//   PLAYWRIGHT_MODULE=... node tools/play-tests/drive-keys.cjs <held | some | first | good ...> [from seed] [to seed] [picture.png]      one line for each race; at most three at a time on this computer
const { bench } = require('./browser.cjs'), [, , name = 'some', from = '1', to = from, picture = ''] = process.argv;
(async () => {
  const { line } = await import('./drive-keys.mjs'), lab = await bench(), runs = [];
  try {
    for (let seed = +from; seed <= +to; seed++) {
      const page = await lab.open(`play=drive&seed=${seed}`, { path: 'experience.html' }); let busy = Promise.resolve(), sent = 0; await page.exposeFunction('__key', (code, on) => { sent++; busy = busy.then(() => (on ? page.keyboard.down(code) : page.keyboard.up(code))).catch(() => {}); });
      await page.phase('start'); await page.waitForTimeout(800); await page.keyboard.press('Enter'); await page.phase('running');
      await page.evaluate(async ([name, seed]) => {
        const { keysOf, count } = await import('/tools/play-tests/drive-keys.mjs'), play = window.__exp.play, act = keysOf(name, seed), tally = count(), now = {}, out = window.__out = { frames: 0, slow: 0 }; let last = -1, before = performance.now(), seen = null;
        const key = (code, on) => { if (!!now[code] === on) return; now[code] = on; window.__key(code, on); };
        const loop = () => {
          const s = play.state; if (s) seen = s; if (!s || s.done || ['result', 'ended'].includes(play.phase)) { for (const code in now) key(code, false); const r = seen, me = r.runs[0]; out.result = { ...tally.got, home: me.finish !== null, place: r.place, best: me.best ?? 999, time: r.time, kmh: out.kmh }; out.done = true; return; }
          requestAnimationFrame(loop); if (play.phase !== 'running' || s.tick === last) return; last = s.tick; const at = performance.now(); out.frames++; if (at - before > 34) out.slow++; before = at;
          const c = s.cars[0], k = act(s.time, c, s.cars.slice(1).filter((o) => !(o.ghost > 0))); tally.see(s); out.kmh = Math.max(out.kmh || 0, c.speed * 3.6); key('ArrowLeft', k.key < 0); key('ArrowRight', k.key > 0); key('ArrowUp', k.up); key('ArrowDown', k.down);
        }; loop();
      }, [name, seed]);
      const began = Date.now(); while (!(await page.evaluate(() => window.__out.done)) && Date.now() - began < 420000) await page.waitForTimeout(1000); const out = await page.evaluate(() => window.__out), r = out.result; if (!r) { console.log(`${name} seed ${seed}: no end after 420 s`, page.errors.slice(0, 2)); continue; }
      runs.push(r); console.log(line(name, [r]), `| seed ${seed}, top ${r.kmh.toFixed(1)} km/h, ${sent} key events, ${out.frames} pictures, ${out.slow} slow${page.errors.length ? `, ERRORS ${page.errors.join(' | ').slice(0, 300)}` : ''}`); if (picture) { await page.waitForTimeout(2500); await page.screenshot({ path: picture }); } await page.context().close();
    }
    if (runs.length > 1) console.log('ALL', line(name, runs));
  } finally { await lab.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
