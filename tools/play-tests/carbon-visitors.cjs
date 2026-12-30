// Beat the Cure on the real page with real input, played by the two people made of numbers that the clock is set for (carbon-players.mjs): the same hand as in the tests of the rules, but its brush goes through the
// mouse, a finger on the glass or the keys. The page's time is stepped by hand, so a busy computer makes nobody late. PLAYWRIGHT_MODULE set; TMP and TEMP on E:.
//   node tools/play-tests/carbon-visitors.cjs [mouse|finger|keys] [slow|fast] [rounds, 2]
const { bench } = require('./browser.cjs'), assert = require('node:assert/strict'), [onlyWay, onlyMode, rounds = 2] = process.argv.slice(2), PHONE = { width: 390, height: 844, touch: true, scale: 1 };
const CODE = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', hold: 'Space', dip: 'KeyD' };
async function round(lab, way, mode, seed) {
  const page = await lab.open(`play=carbonSeat&room=0&project=none&seed=${seed}&mode=${mode}`, way === 'finger' ? PHONE : {}); await page.phase('start');
  await page.evaluate(async ([who, seconds]) => {
    const { person, PEOPLE } = await import('/tools/play-tests/carbon-players.mjs'), { makeSpot } = await import('/tools/studio-play-20270119/carbon-spot.js'), core = await import('/play/20270119/carbon-core.js'), p = window.__exp.play, spot = await makeSpot(p), hand = person(core, PEOPLE[who]), keys = { x: 0, v: 0 }; p.manual(true); p.start({ countdown: false }); for (let n = 0; n < 90; n++) p.step(1 / 60); if (p.state.setsAt !== seconds || p.state.left !== seconds) throw new Error(`${p.state.setsAt} s, not ${seconds}`);
    const cup = () => { const { pot } = Object.fromEntries(p.context.stage.scene.getObjectByName('pot') ? [['pot', p.context.stage.scene.getObjectByName('pot')]] : []); return spot.project(pot.position.x, 0.07, pot.position.z); }; let sticks = 0;
    window.__visit = () => { // one step of the game, then what the hand does next, in the window's pixels and as keys
      p.step(1 / 60); const s = p.state; if (s.over || p.result) return { over: true }; if (core.resinOf(s) === 'tacky') sticks++; const o = hand(s), [x, y] = o.dip ? cup() : spot(o.x, o.v), dx = o.x - s.hand.x, dv = o.v - s.hand.v, go = (d, was) => (Math.abs(d) > (was ? 12 : 34) ? Math.sign(d) : 0); keys.x = o.dip ? 0 : go(dx, keys.x); keys.v = o.dip ? 0 : go(dv, keys.v);
      return { x, y, down: o.down, dip: o.dip, keys: { left: keys.x < 0, right: keys.x > 0, up: keys.v > 0, down: keys.v < 0, hold: o.down, dip: o.dip } };
    }; window.__saw = () => { const s = p.state; return { ...p.result, left: s.left, why: s.why, at: s.at, tacky: sticks / 60, phase: p.phase }; };
  }, [mode === 'slow' ? 'newcomer' : 'practised', mode === 'slow' ? 60 : 35]);
  const cdp = way === 'finger' ? await page.context().newCDPSession(page) : null, touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points }), button = way === 'finger' ? await page.evaluate(() => { const r = document.querySelector('.rh .hands .act.main').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }) : null, held = {}; let on = null;
  for (let n = 0; n < 70 * 60; n++) {
    const o = await page.evaluate(() => window.__visit()); if (o.over) break;
    if (way === 'keys') { for (const [name, code] of Object.entries(CODE)) if (Boolean(held[name]) !== o.keys[name]) { held[name] = o.keys[name]; await page.keyboard[held[name] ? 'down' : 'up'](code); } }
    else if (way === 'mouse') { const press = o.down || o.dip; await page.mouse.move(o.x, o.y); if (press !== Boolean(on)) { await page.mouse[press ? 'down' : 'up'](); on = press; } }
    else { const want = o.dip ? 'dip' : o.down ? 'work' : null, at = o.dip ? button : { x: o.x, y: o.y + 44 }; if (on && on !== want) { await touch('touchEnd', []); on = null; } if (want) { await touch(on ? 'touchMove' : 'touchStart', [at]); on = want; } }
  }
  for (const [name, code] of Object.entries(CODE)) if (held[name]) await page.keyboard.up(code); if (way === 'mouse' && on) await page.mouse.up(); if (way === 'finger' && on) await touch('touchEnd', []);
  const r = await page.evaluate(() => { for (let n = 0; n < 240; n++) window.__exp.play.step(1 / 60); return window.__saw(); }); assert.deepEqual(page.errors, []); await page.context().close(); return r;
}
(async () => {
  const lab = await bench(); let bad = 0;
  try {
    for (const mode of ['slow', 'fast']) for (const way of ['mouse', 'finger', 'keys']) {
      if ((onlyWay && onlyWay !== way) || (onlyMode && onlyMode !== mode)) continue; const got = []; for (let k = 0; k < Number(rounds); k++) got.push(await round(lab, way, mode, 200 + k));
      const [a, b] = mode === 'slow' ? [6, 15] : [2, 8], well = got.filter((r) => r.why === 'sealed' && r.left >= a && r.left <= b).length; console.log(`${mode} resin, ${way}: ${well} of ${got.length} with ${a} to ${b} s left;`, got.map((r) => `${r.why} at step ${r.at}, ${r.left.toFixed(1)} s left, tacky for ${r.tacky.toFixed(0)} s, ${r.score}`).join(' | ')); if (got.some((r) => r.why !== 'sealed')) bad++;
    }
  } finally { await lab.close(); } process.exitCode = bad ? 1 : 0;
})();
