// Whole builds in Chrome through the page itself: the simulated player of kit-core.js moves a pointer, a finger or keys over the bench in the
// real frame, and the page finds out by itself what was meant. Shows that picture, hand and rules are the same place, on a computer and on an upright phone.
//   node tools/play-tests/kit-hands.cjs [mouse|thumb|keys|small|low|desk|all] [seed]      (small, low: a thumb on 360x640 and 844x390; desk: the mouse on 1024x768)
const { bench } = require('./browser.cjs'), which = process.argv[2] || 'all', seed = Number(process.argv[3] || 5);
const sizes = { mouse: { width: 1440, height: 900 }, thumb: { width: 390, height: 844, touch: true, scale: 2 }, keys: { width: 1280, height: 720 }, small: { width: 360, height: 640, touch: true, scale: 2, device: 'thumb' }, low: { width: 844, height: 390, touch: true, scale: 2, device: 'thumb' }, desk: { width: 1024, height: 768, device: 'mouse' } };
// The build by one device on a page whose clock is held (play.manual): { done, faults, state ... }
// film: only the hands are set up, window.__go(steps, true) is called by whoever films, the camera travels as it does for a visitor
async function drive(page, { device, seed = 5, skill = 0.8, film = false }) {
  await page.evaluate(({ device, seed, skill, film }) => {
    const p = window.__exp.play, { core } = window.__kit, s = window.__kit.live, act = core.bot(skill, { device, seed }), S = window.__hands = { n: 0, off: 0, faults: [], done: false }, touch = device === 'thumb';
    let down = false, xy = [0, 0], base = [0, 0], push = false, wind = 0; const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code === 'Space' ? ' ' : code, bubbles: true, cancelable: true }));
    const where = () => document.elementFromPoint(xy[0], xy[1]) || document.body, send = (type, el = where(), id = 1, at = xy) => el.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: touch ? 'touch' : 'mouse', isPrimary: id === 1, button: type === 'pointermove' ? -1 : 0, buttons: 1, clientX: at[0], clientY: at[1], bubbles: true, cancelable: true })); let held = null, thumbOn = null;
    const main = () => [...document.querySelectorAll('.hands button')].filter((b) => b.offsetWidth).sort((a, b) => b.offsetWidth - a.offsetWidth)[0], small = () => [...document.querySelectorAll('button.act')].find((b) => /next/i.test(b.textContent) && b.offsetWidth);
    window.__go = (steps, paint = false) => { for (let i = 0; i < steps && !S.done; i++) {
      const q = act(s) || {}; S.n++;
      if (q.at) { const [x, y] = window.__kit.screen(q.at); base = [x, y]; if (!down) xy = [x, y]; }
      const twist = q.twist || 0; if (twist && down) xy = [xy[0], xy[1] - twist]; else if (q.at && !(core.work(s) === 'tune' && down)) xy = base;
      if (q.at && (!touch || q.down || down)) { if (!down && q.down) { if (!touch) send('pointermove'); held = where(); S.on = held.className; if (held.closest('button')) S.faults.push(`${core.work(s)}: a ${held.textContent.trim()} button lies there`); send('pointerdown', held); down = true; } else send('pointermove', down ? held : where()); if (core.work(s) !== 'tune') { const back = window.__kit.back(); if (back && (down || !touch) && xy[0] >= 0 && xy[1] >= 0 && xy[0] < innerWidth && xy[1] < innerHeight) { const d = Math.hypot(back[0] - q.at[0], back[1] - q.at[1]); if (d > S.off) { S.off = d; S.worst = `${s.look} ${q.at.map(Math.round)} -> ${back.map(Math.round)} at ${xy.map(Math.round)}`; } } } }
      if (down && !q.down) { send('pointerup', held); down = false; }
      if (Boolean(q.act) !== push) { push = Boolean(q.act); if (touch) { if (push) { thumbOn = main(); if (!thumbOn) S.faults.push(`${core.work(s)}: no button to hold`); } const b = thumbOn?.getBoundingClientRect(); if (b) send(push ? 'pointerdown' : 'pointerup', thumbOn, 2, [b.left + b.width / 2, b.top + b.height / 2]); } else key(push ? 'keydown' : 'keyup', 'Space'); }
      const taps = []; if (q.take) { if (touch) { const b = small(); if (b) { const r = b.getBoundingClientRect(), at = [r.left + r.width / 2, r.top + r.height / 2]; send('pointerdown', b, 3, at); taps.push(() => send('pointerup', b, 3, at)); } else S.faults.push(`${core.work(s)}: no Next`); } else { key('keydown', 'Enter'); taps.push(() => key('keyup', 'Enter')); } }
      if (q.go) for (const code of [q.go[0] > 0 && 'ArrowRight', q.go[0] < 0 && 'ArrowLeft', q.go[1] > 0 && 'ArrowUp', q.go[1] < 0 && 'ArrowDown']) if (code) { key('keydown', code); taps.push(() => key('keyup', code)); }
      if (q.turn) { if (device === 'mouse') where().dispatchEvent(new WheelEvent('wheel', { deltaY: 100 * Math.sign(q.turn), bubbles: true, cancelable: true, clientX: xy[0], clientY: xy[1] })); }
      const w = Math.sign(q.wind || 0); if (w !== wind) { if (wind) key('keyup', wind > 0 ? 'ArrowUp' : 'ArrowDown'); if (w) key('keydown', w > 0 ? 'ArrowUp' : 'ArrowDown'); wind = w; }
      const look = s.look; p.step(1 / 120, { rate: 120, draw: paint ? i === steps - 1 : S.n % 20 === 0 }); for (const up of taps) up(); S.xy = xy; S.down = down; S.button = push; if (!film && (s.look !== look || core.lookOf(s).name.startsWith('stand'))) window.__kit.look();
      if (s.done || p.phase === 'done' || S.n > 60000) S.done = true;
    } return { ...S, phase: p.phase, step: core.next(s).name, time: s.time, state: { done: s.done, count: s.count, added: s.added, care: core.care(s), total: core.total(s) } }; };
  }, { device, seed, skill, film }); if (film) return null;
  let out = null; for (let n = 0; n < 400; n++) { out = await page.evaluate(() => window.__go(240)); if (out.done) break; }
  return out;
}
module.exports = { drive, sizes };
if (require.main === module) (async () => {
  const lab = await bench(); let bad = 0;
  for (const [name, size] of Object.entries(sizes)) { if (which !== 'all' && which !== name) continue; const device = size.device || name;
    const page = await lab.open(`play=education&seed=${seed}&project=none&room=0`, size); await page.phase(['start', 'failed']); await page.evaluate(() => { window.__exp.play.manual(true); window.__exp.play.start({ countdown: false }); window.__exp.play.step(2.5); });
    const out = await drive(page, { device, seed });
    const good = out.state.done === 'built' && !out.faults.length && !page.errors.length; if (!good) bad++; console.log(good ? 'ok  ' : 'BAD ', name, JSON.stringify(out), page.errors.slice(0, 3)); await page.context().close();
  }
  await lab.close(); process.exitCode = bad ? 1 : 0;
})().catch((error) => { console.error(error); process.exit(1); });
