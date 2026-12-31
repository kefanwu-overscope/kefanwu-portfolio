// A real mouse, finger or keyboard for POINT CLOUD NINE: a written player (scan-people.mjs) says where to look and when to mark, this turns it into input the
// browser gets from outside, 60 pictures a second with the time stepped by hand. Used by scan-browser.cjs and scan-film.cjs.
//   const h = await hand(page, 'mouse' | 'touch' | 'keys', { who: 'good', seed });  await h.play({ until: (s) => ..., frame: async (s) => {} })
const KEYS = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' };
async function hand(page, how, { who = 'good', seed = 1, step = 1 / 60 } = {}) {
  const { width: W, height: H } = page.viewportSize(), cdp = how === 'touch' ? await page.context().newCDPSession(page) : null;
  await page.evaluate(async ([who, seed, how]) => {
    const people = await import('/tools/play-tests/scan-people.mjs'), core = await import('/play/20270204/scan-core.js'), { EYE } = await import('/play/20270204/scan-cloud.js'), play = window.__exp.play, D = Math.PI / 180; play.manual(true);
    let act = core.player(people.PEOPLE[who])(seed); if (how === 'keys') act = people.onKeys(act); let mark = null;
    const farAt = (x, y) => play.state.things.find((t) => x > t.box[0] - 1 && x < t.box[2] + 1 && y > t.box[1] - 1 && y < t.box[3] + 1)?.d ?? 8, spot = (x, y) => { const { camera, THREE } = play.context, v = new THREE.Vector3(Math.sin(x * D) * Math.cos(y * D), Math.sin(y * D), -Math.cos(x * D) * Math.cos(y * D)).multiplyScalar(farAt(x, y)).add(EYE).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z]; };
    // (the view stands a little beside the scanner's eye, so a thing is seen where its distance puts it)
    window.__hand = { spot, core, next(dt) { if (dt) play.step(dt); const s = play.state, now = { phase: play.phase, part: s.phase, round: s.round, wanted: s.wanted, found: s.found, cleared: s.cleared, battery: s.battery, done: s.done, time: s.time, aim: s.aim, score: s.score, wrong: s.wrong, bumps: s.bumps, floor: play.context.hud.floor() }; if (s.done || play.phase !== 'running') return now;
      let i = {}; for (let n = 0; n < Math.round((dt || 0) * 120); n += 1) { i = act(s); if (i.mark) mark = typeof i.mark === 'object' ? i.mark : how === 'touch' && i.aim ? { x: i.aim[0], y: i.aim[1] } : { x: s.aim[0], y: s.aim[1] }; } // (it thinks as often as the rules run)
      const axis = core.roundOf(s).axis; if (i.aim || mark) { const [x, y] = mark ? [mark.x, mark.y] : [axis && !mark ? s.aim[0] : i.aim[0], i.aim[1]]; now.at = spot(x, y); } now.scan = Boolean(i.scan); now.turn = i.turn; now.mark = Boolean(mark); if (mark && !this.goal) this.goal = mark; mark = null; if (this.goal) now.goal = spot(this.goal.x, this.goal.y); return now; } };
  }, [who, seed, how]);
  let x = W / 2, y = H / 2, down = false, held = new Set(), after = null, rest = 0; const point = () => [{ x, y }];
  const put = async (on) => { if (on === down) return; down = on; if (how === 'mouse') await (on ? page.mouse.down() : page.mouse.up()); else await cdp.send('Input.dispatchTouchEvent', { type: on ? 'touchStart' : 'touchEnd', touchPoints: on ? point() : [] }); };
  const go = async (a, b) => { x = Math.min(W - 6, Math.max(6, a)); y = Math.min(H - 6, Math.max(6, b)); if (how === 'mouse') await page.mouse.move(x, y); else if (down) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point() }); };
  const keys = async (want) => { for (const k of [...held]) if (!want.has(k)) { held.delete(k); await page.keyboard.up(k); } for (const k of want) if (!held.has(k)) { held.add(k); await page.keyboard.down(k); } };
  const under = (y, floor) => (y + 62 <= floor - 130 ? y + 62 : (y + 62 * floor / 130) / (1 + 62 / 130)); // (the beam stands above the finger, less so near the lower edge: scanner.js)
  const api = { get at() { return [x, y, down]; }, release: async () => { if (how === 'keys') await keys(new Set()); else await put(false); },
    async play({ until, frame, most = 3600, look } = {}) { let s = null; for (let n = 0; n < most; n += 1) { s = await page.evaluate((dt) => window.__hand.next(dt), step); await frame?.(s); if (until?.(s) || s.done) break; if (s.phase !== 'running' || s.part !== 'hunt') { after = null; await api.release(); continue; }
        if (how === 'keys') { const w = new Set(); if (s.turn) { if (s.turn[0]) w.add(s.turn[0] < 0 ? KEYS.left : KEYS.right); if (s.turn[1]) w.add(s.turn[1] < 0 ? KEYS.down : KEYS.up); } if (s.scan) w.add('Space'); if (s.mark) w.add('Enter'); await keys(w); continue; }
        if (s.goal && !after) { if (s.time < rest) { await page.evaluate(() => { window.__hand.goal = null; }); } else { after = { step: 0 }; rest = s.time + 0.45; } }
        if (after && how === 'touch' && (s.goal[0] < 24 || s.goal[0] > W - 24) && (after.turn = (after.turn ?? 0) + 1) < 120) { [x, y] = [s.goal[0] < 24 ? 10 : W - 10, Math.min(s.floor - 8, Math.max(60, s.goal[1]))]; await put(true); continue; } // (outside a narrow picture: a finger held at the edge turns it)
        if (after) { after.step += 1; if (after.step < 10) { await put(false); const [a, b] = s.goal, k = after.step < 7 ? 0.45 : 1; if (how === 'mouse') await go(x + (a - x) * k, y + (b - y) * k); else [x, y] = [a, b]; } else if (after.step === 10) { if (x === Math.min(W - 6, Math.max(6, x))) await put(true); } else { await put(false); after = null; await page.evaluate(() => { window.__hand.goal = null; }); } continue; } // (the picture turns with the pointer: it goes after the thing for a moment, then clicks)
        if (!s.at) { await put(false); continue; } const [gx, gy] = s.at, ty = how === 'touch' ? under(gy, s.floor) : gy, dx = gx - x, dy = Math.min(ty, s.floor - 4) - y, far = Math.hypot(dx, dy), most2 = 42, k = Math.min(0.32, most2 / Math.max(1, far)); if (how === 'touch' && !down) { [x, y] = [gx, Math.min(ty, s.floor - 4)]; x = Math.min(W - 6, Math.max(6, x)); } else await go(x + dx * k, y + dy * k); await put(s.scan); }
      await api.release(); return s; } };
  return api;
}
module.exports = { hand };
