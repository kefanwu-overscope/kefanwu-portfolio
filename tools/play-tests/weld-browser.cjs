// TIG Master in headless Chrome: real fingers, a real mouse and real keys play it from the start to the result; what goes wrong is seen, told and heard;
// it fits every size, keeps to its budget and leaves nothing behind.
//   node tools/play-tests/weld-browser.cjs [thumbs|mouse|keys|newkeys|moments|still|alone|sizes|budget|speed]      (PLAYWRIGHT_MODULE set)
const { bench, AT } = require('./browser.cjs'), assert = require('node:assert/strict'), only = process.argv[2], say = (...words) => console.log(...words);
const URL_ = 'play=weld&seed=7&room=0&project=none', PHONE = { width: 390, height: 844, touch: true, scale: 1 };
const run = (page, seconds) => page.evaluate((t) => { for (let i = 0; i < Math.round(t * 60); i++) window.__exp.play.step(1 / 60); const p = window.__exp.play, s = p.state; return { phase: p.phase, t: s.t, x: s.torch.x, y: s.torch.y, on: s.torch.on, width: s.pool.on ? s.pool.width : 0, current: s.torch.current, down: s.rod.down, code: p.result?.code, ok: p.result?.ok, fused: p.result?.fused, score: s.score }; }, seconds);
const middle = (page, selector) => page.locator(selector).evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }; });
const begin = async (page) => { await page.playing(); await page.hooks((p) => p.manual(true)); await run(page, 0.2); };
const wish = (s) => Math.min(0.85, Math.max(0.2, s.current + 0.16 * (4.7 - s.width)));
const HAND = { torch: '.carry:visible', rod: '.hands .act.main:visible', fader: '.fader:visible', ring: '.dial[role="slider"]:visible' }; // the torch's pad, the rod's button, the current on a phone and on a computer
const until = (page, phase, most = 6) => page.evaluate(async ([phase, most]) => { const p = window.__exp.play; for (let i = 0; i < most * 60 && p.phase !== phase; i++) { p.step(1 / 60); if (i % 6 === 0) await new Promise((r) => setTimeout(r, 4)); } if (p.phase !== phase) throw new Error(`still ${p.phase}, not ${phase}`); }, [phase, most]);
const parts = {
  // Three fingers at once: the right thumb on the torch's plate (it takes a new grip when it has gone far), the left one on the rod, a third on the slider.
  async thumbs(lab) {
    for (const size of [PHONE, { width: 844, height: 390, touch: true, scale: 1 }, { width: 320, height: 568, touch: true, scale: 1 }]) {
      const page = await lab.open(URL_, size), cdp = await page.context().newCDPSession(page), on = new Map(); await begin(page);
      const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...on.values()] }), put = async (id, x, y) => { on.set(id, { id, x, y }); await send('touchStart'); }, go = async (id, x, y) => { on.set(id, { id, x, y }); await send('touchMove'); }, lift = async (id) => { const one = on.get(id); on.delete(id); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [one] }); }; // (the finger that goes is named)
      const pad = await middle(page, HAND.torch), rod = await middle(page, HAND.rod), field = await page.locator(HAND.fader).evaluate((el) => { const r = el.getBoundingClientRect(), foot = parseFloat(getComputedStyle(el).paddingBottom); return { x: r.x + r.width / 2, bottom: r.bottom - foot, h: r.height - foot }; }), c1 = await page.evaluate(() => window.__exp.play.context.hud.controls.get('Current').value), knob = { x: field.x, y: field.bottom - c1 * field.h }, right = pad.x + pad.w / 2 - 14; let s = await run(page, 0.1), x = right, most = 0, grips = 1, c0 = s.current, since = 0, next = 0, last = 0;
      await put(1, x, pad.y); s = await run(page, 0.1); assert.ok(s.on, 'the torch\'s thumb strikes the arc'); await put(3, knob.x, knob.y);
      for (let i = 0; i < 700 && s.phase === 'running' && s.x < 71.8; i++) {
        if (s.width > 4 || last) { last = 1; const px = 3 * (4 / 60) / 0.30; x -= px; if (x < pad.x - pad.w / 2 + 4) { await lift(1); await run(page, 0.15); x = right; await put(1, x, pad.y); grips++; } else await go(1, x, pad.y); }
        if (s.t > next && s.width > 3.4) { await put(2, rod.x, rod.y); most = Math.max(most, on.size); s = await run(page, 0.07); assert.ok(s.down || s.phase !== 'running', 'the rod is down while its button is'); await lift(2); next = s.t + 0.72; }
        if (s.t - since > 0.3 && s.width) { since = s.t; await go(3, knob.x, knob.y - (wish(s) - c0) * field.h); }
        s = await run(page, 4 / 60); if (process.env.TELL && i % 25 === 0) say(JSON.stringify(s), grips, x | 0);
      }
      await run(page, 0.9); for (const id of [...on.keys()]) await lift(id); s = await run(page, 4); say(`${size.width}x${size.height}: three fingers at once (${most}), ${grips} grips, ${JSON.stringify({ code: s.code, fused: s.fused, score: s.score, phase: s.phase })}`);
      assert.equal(most, 3); assert.equal(s.phase, 'done'); assert.ok(s.fused > 0.85, `joined ${s.fused}`); assert.deepEqual(page.errors, []); await page.context().close();
    }
  },
  // The mouse: wherever it stands, the first press strikes the arc at the start; then the torch goes with the hand's movement (a still hand is a still torch), each press feeds,
  // the wheel is the current. Once from the picture, once from the rod's own plate (near where Start was), once from far left, where little way is left to the hand. On its way it crosses the ring: that must not hold it.
  async mouse(lab) {
    for (const [where, from] of [['in the picture', [900, 330]], ['on the rod\'s plate', [1240, 800]], ['far left', [330, 400]]]) {
      const page = await lab.open(URL_, {}); await begin(page); await run(page, 1.6); let mx = from[0], next = 0, x = 2, since = 0, least = mx; const hand = () => page.evaluate(() => { const h = window.__exp.play.context.stage.scene.userData.hand; return [h.x, h.gear || 0.14]; });
      await page.mouse.move(...from); let s = await run(page, 0.4); assert.ok(!s.on && Math.abs(s.x - 2) < 0.1, `the torch waits at the start, not at ${s.x}`); await page.mouse.down(); s = await run(page, 0.1); assert.ok(s.on && !s.down, 'the first press strikes and does not feed'); await page.mouse.move(1260, 560); await page.mouse.move(...from); assert.equal(await page.evaluate(([x, y]) => document.elementFromPoint(x, y).className, [1260, 560]), 'play-surface', 'the ring lets the welding hand through'); await page.evaluate(() => { window.__exp.play.context.stage.scene.userData.hand.x = 2; }); await page.mouse.up(); s = await run(page, 1.3); assert.ok(Math.abs(s.x - 2) < 0.1, `a still hand, but the torch went to ${s.x}`);
      for (let i = 0; i < 700 && s.phase === 'running' && s.x < 71.8; i++) { x = Math.min(73, x + 3 * 4 / 60); const [at, gear] = await hand(); mx = Math.max(0, mx - (x - at) / gear); least = Math.min(least, mx); await page.mouse.move(mx, from[1] + 10 * Math.sin(i / 9)); if (s.t > next && s.width > 3.4) { await page.mouse.down(); s = await run(page, 0.07); if (next) assert.ok(s.down || s.phase !== 'running', 'a press feeds the rod'); await page.mouse.up(); next = s.t + 0.72; } if (s.t - since > 0.35 && s.width && Math.abs(4.7 - s.width) > 0.25) { since = s.t; await page.mouse.wheel(0, s.width > 4.7 ? 100 : -100); } s = await run(page, 4 / 60); }
      await run(page, 1); s = await run(page, 4); say(`mouse, ${where}: ${JSON.stringify(s)}, as far left as ${least.toFixed(0)}`); assert.equal(s.phase, 'done'); assert.ok(s.fused > 0.9); assert.deepEqual(page.errors, []); await page.context().close();
    }
  },
  // Keys alone, from the start screen through the result into the next go and out.
  async keys(lab) {
    const page = await lab.open(URL_, {}); await page.phase('start'); await page.settled(); await page.keyboard.press('Enter'); await page.phase('running'); await page.hooks((p) => p.manual(true)); let s = await run(page, 0.3);
    await page.keyboard.press('Space'); s = await run(page, 0.1); assert.ok(s.on, 'Space strikes'); let left = false, next = 0; const key = async (code, on) => { await page.keyboard[on ? 'down' : 'up'](code); };
    for (let i = 0; i < 800 && s.phase === 'running' && s.x < 71.9; i++) { if (s.width > 4 && !left) { left = true; await key('ArrowLeft', true); } if (s.t > next && s.width > 3.4) { await key('Space', true); s = await run(page, 0.07); await key('Space', false); next = s.t + 0.72; } if (s.width > 5) { await key('KeyS', true); s = await run(page, 0.1); await key('KeyS', false); } else if (s.width && s.width < 4.2) { await key('KeyW', true); s = await run(page, 0.1); await key('KeyW', false); } else s = await run(page, 4 / 60); }
    await key('ArrowLeft', false); await run(page, 1); s = await run(page, 4); say(`keys: ${JSON.stringify(s)}`); assert.equal(s.phase, 'done'); assert.ok(s.fused > 0.85);
    await page.hooks((p) => p.manual(false)); await page.waitForTimeout(900); assert.equal(await page.locator(AT.again).count(), 1); await page.keyboard.press('Enter'); await page.phase('running'); const again = await page.evaluate(() => { const s = window.__exp.play.state; return { t: s.t, on: s.torch.on, x: s.torch.x, score: s.score }; }); assert.ok(again.t < 1 && !again.on && again.x < 3 && again.score === 0, JSON.stringify(again));
    await page.out(); assert.deepEqual(page.errors, []); await page.context().close();
  },
  // Somebody new to it, about 0.35 s late, with real keys and the words that stand on the screen (weld-keys.mjs): five runs who do one thing at a time, five who hold the arrow while they tap. Four of five have to be joined.
  async newkeys(lab) {
    for (const way of ['one', 'two']) {
      const got = [];
      for (let seed = 101; seed <= 105; seed++) {
        const page = await lab.open(URL_.replace('seed=7', `seed=${seed}`), {}); await begin(page); const CODE = { left: 'ArrowLeft', space: 'Space', s: 'KeyS', w: 'KeyW' }, down = { left: false, space: false, s: false, w: false };
        await page.evaluate(async ([seed, way]) => { const { newcomer } = await import('/tools/play-tests/weld-keys.mjs'); window.__person = newcomer({ seed, way }); }, [seed, way]);
        for (let n = 0; n < 900; n++) { // (steps until the hand wants another key, then the real key goes down or up)
          const { keys, over } = await page.evaluate((was) => { const p = window.__exp.play, tell = document.querySelector('.rh .tell'); for (let i = 0; i < 240; i++) { const said = tell?.checkVisibility() ? tell.textContent : '', word = /too hot/i.test(said) ? 'hot' : /too cold/i.test(said) ? 'cold' : /ring fill/i.test(said) ? 'wait' : said, keys = window.__person(p.state, word); if (p.phase !== 'running' || p.result) return { over: true, keys: { left: false, space: false, s: false, w: false } }; if (Object.keys(keys).some((k) => keys[k] !== was[k])) return { keys, over: false }; p.step(1 / 60); } return { keys: was, over: false }; }, down);
          for (const k of Object.keys(keys)) if (keys[k] !== down[k]) { await page.keyboard[keys[k] ? 'down' : 'up'](CODE[k]); down[k] = keys[k]; } if (over) break; await page.evaluate(() => window.__exp.play.step(1 / 60));
        }
        await run(page, 3); const r = await page.hooks((p) => p.result && { ok: p.result.ok, code: p.result.code, score: p.result.score, time: p.result.time }); got.push(r); assert.deepEqual(page.errors, []); await page.context().close();
      }
      say(`new keys, ${way}:`, got.map((r) => `${r?.code} ${r?.score} ${r?.time?.toFixed(0)} s`).join(', ')); assert.ok(got.filter((r) => r?.ok).length >= 4, `${way}: ${JSON.stringify(got)}`); assert.ok(got.every((r) => r.score > 4000));
    }
  },
  // Everything that can happen, and that each has its word on the screen and its sound.
  async moments(lab) {
    const wanted = { touch: ['Touched: less rod', 'touch', `(s)=>({x:4,y:0,current:.6,arc:true,rod:false,gap:s.t>5.5?.05:2.4})`, 9], hole: ['Burned through', 'hole', `(s)=>({x:Math.min(16,Math.max(0,(s.t-1.5)*3)),y:0,current:1,arc:true,rod:s.t>1.5&&s.t%.7<.1})`, 14], lump: ['Rod too early', 'lump', `(s)=>({x:Math.max(0,(s.t-1.5)*3),y:0,current:s.t>7?.15:.6,arc:true,rod:s.t%.75<.09&&s.t>1.5})`, 12], cold: ['Too cold: wheel up', null, `(s)=>({x:Math.max(0,(s.t-.8)*3),y:0,current:.15,arc:true,rod:false})`, 8], hot: ['Too hot: wheel down', null, `(s)=>({x:Math.max(0,(s.t-1.5)*2.4),y:0,current:.95,arc:true,rod:s.t%.7<.1&&s.t>1.5})`, 8], side: ['Back to the joint', null, `(s)=>({x:Math.max(0,(s.t-1.5)*3),y:s.t>4?4.5:0,current:.6,arc:true,rod:s.t%.7<.1&&s.t>1.5})`, 9], joined: ['They are joined', 'good', '1', 9], wait: ['Click to start welding', null, `()=>({x:2,y:0,current:.6,arc:false,rod:false})`, 1] };
    for (const [name, [words, sound, hands, seconds]] of Object.entries(wanted)) {
      const page = await lab.open(URL_, { width: 1000, height: 700 }); await begin(page);
      const got = await page.evaluate(({ hands, seconds }) => { const p = window.__exp.play, audio = p.context.audio, cue = audio.cue, heard = new Set(), read = new Set(), twice = new Set(); audio.cue = (name, o) => { heard.add(name); return cue?.(name, o); }; p.bot(eval(hands)); for (let i = 0; i < seconds * 60; i++) { p.step(1 / 60); const t = document.querySelector('.rh .tell'); if (t?.checkVisibility() && t.textContent) { read.add(t.textContent); const own = document.querySelector('.dial .word'); if (own?.checkVisibility() && own.textContent) twice.add(`${t.textContent} / ${own.textContent}`); } } return { heard: [...heard], read: [...read], twice: [...twice], marks: { hole: p.state.hole ? [...p.state.hole].some(Boolean) : null } }; }, { hands, seconds });
      say(name, JSON.stringify(got)); assert.ok(got.read.includes(words), `${name}: "${words}" was not to be read`); if (sound) assert.ok(got.heard.includes(sound), `${name}: ${sound} was not heard`); for (const line of got.read) { assert.ok(line.split(/\s+/).length <= 4, line); assert.ok(!/[^\x20-\x7e]/.test(line), line); } assert.deepEqual(got.twice, [], 'two words at once'); assert.deepEqual(page.errors, []); await page.context().close();
    }
  },
  // Less movement asked for: nothing turns, nothing travels, and it can still be played to the end.
  async still(lab) {
    const page = await lab.open(URL_, { still: true }); await begin(page); await page.hooks((p) => p.bot(1)); const eye = () => page.evaluate(() => window.__exp.play.context.stage.camera.quaternion.toArray().map((v) => +v.toFixed(5)).join()); await run(page, 3); const a = await eye(); await run(page, 12); assert.equal(await eye(), a, 'the camera does not turn'); let s = await run(page, 16); assert.equal(s.phase, 'done'); const picture = () => page.evaluate(() => { const g = window.__exp.play.context.stage.scene.children.map((c) => c.rotation.toArray().slice(0, 3).join()).join('|'); return g; }); const b = await picture(); await run(page, 3); assert.equal(await picture(), b, 'the piece does not turn'); say('still: done', s.code); assert.deepEqual(page.errors, []); await page.context().close();
  },
  // The very first word names the hands that pressed Start; a second finger on the picture does not take the arc from the thumb; a press between two steps is not lost; the last seconds are shown.
  async newcomer(lab) {
    const first = async (size, how) => { const page = await lab.open(URL_, size); await page.phase('start'); await page.settled(); if (how === 'keys') await page.keyboard.press('Enter'); else await page.locator(AT.start)[how](); await page.phase('running'); await page.waitForFunction(() => { const t = document.querySelector('.rh .tell'); return t?.checkVisibility({ opacityProperty: true }) && t.textContent; }); return [page, await page.locator('.rh .tell').first().textContent()]; };
    for (const [size, how, wanted] of [[{}, 'keys', 'Space starts the arc'], [{}, 'click', 'Click to start welding'], [PHONE, 'tap', 'Hold the torch']]) {
      const [page, word] = await first(size, how); assert.equal(word, wanted); await page.hooks((p) => p.manual(true));
      if (how === 'tap') { const cdp = await page.context().newCDPSession(page), send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }), pad = await middle(page, HAND.torch), one = { id: 1, x: pad.x + 20, y: pad.y }, two = { id: 2, x: 200, y: 300 }; await send('touchStart', [one]); assert.ok((await run(page, 0.5)).on); await send('touchStart', [one, two]); await run(page, 0.2); await send('touchEnd', [two]); assert.ok((await run(page, 1)).on, 'the thumb still holds the torch'); await send('touchEnd', [one]); assert.ok(!(await run(page, 1)).on, 'let go, the arc goes out'); }
      if (how === 'keys') { await page.keyboard.press('Space'); await run(page, 2.6); const coins = () => page.hooks((p) => p.state.ring.coins), before = await coins(); await page.keyboard.press('Space'); await run(page, 0.6); assert.ok(await coins() > before, 'a short press is a coin'); }
      if (how === 'click') { await page.hooks((p) => p.bot((s) => ({ x: 4, y: 0, current: 0.3, arc: true, rod: false }))); let s = await run(page, 40); const glass = () => page.locator('.rh .first').first().innerText(); assert.ok(!/sec left/i.test(await glass())); while (s.t < 47 && s.phase === 'running') s = await run(page, 1); assert.match(await glass(), /1\d sec left/i); }
      assert.deepEqual(page.errors, []); await page.context().close();
    }
    say('newcomer: the first word fits the hand, two fingers, a short press, the last seconds');
  },
  // Left alone it shows itself, and the first touch gives it back.
  async alone(lab) { const page = await lab.open(URL_, {}); await page.phase('start'); await page.waitForFunction(() => window.__exp.play.phase === 'attract', null, { timeout: 15000 }); await page.waitForTimeout(5000); const s = await page.evaluate(() => ({ x: window.__exp.play.state.torch.x, on: window.__exp.play.state.torch.on })); assert.ok(s.on, 'the robot welds'); await page.mouse.move(500, 400); await page.mouse.move(520, 420); await page.mouse.click(520, 420); await page.phase('start'); say('alone: shows itself, then gives way', JSON.stringify(s)); assert.deepEqual(page.errors, []); await page.context().close(); },
  // Every state at every size: nothing cut or covered, and no part of the interface on the pool, its glow or the bead behind it.
  async sizes(lab) {
    for (const [width, height, touch, font] of process.env.SIZES ? JSON.parse(process.env.SIZES) : [[1440, 900], [1280, 720], [1024, 768], [1920, 1080], [768, 1024, 1], [390, 844, 1], [360, 640, 1], [320, 568, 1], [844, 390, 1], [667, 375, 1], [1440, 900, 0, 32], [390, 844, 1, 32]]) {
      const page = await lab.open(URL_, { width, height, touch: !!touch, font: font || 0 }), wrong = {}, look = async (name) => { await page.waitForTimeout(60); wrong[name] = await page.layout(); };
      await page.phase('start'); await page.settled(); await look('start'); await page.hooks((p) => { p.manual(true); p.start({ countdown: true }); }); await until(page, 'countdown'); await run(page, 0.5); await look('count'); await until(page, 'running'); await run(page, 0.1); await look('go'); await run(page, 0.8); await look('first'); await page.hooks((p) => p.bot(1)); const covered = [], at = {};
      for (const [name, seconds] of [['early', 4], ['middle', 8], ['late', 9]]) {
        await run(page, seconds); await look(name); const seen = await page.evaluate(async () => {
          const { corner } = await import('/play/20270119/weld-place.js'), p = window.__exp.play, cam = p.context.stage.camera, here = p.state.torch.x, floor = p.context.hud.floor(), over = [];
          const on = (x, y, out) => { const v = cam.position.clone().fromArray(corner(x, y, out)).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, mm = Math.abs(on(here + 1, 0, 0)[0] - on(here, 0, 0)[0]);
          for (let x = 5; x <= here + 3; x += 1.5) for (const y of [-2.4, 0, 2.4]) { const [a, b] = on(x, y, 0); if (a < 0 || a > innerWidth || b < 0 || b > floor) continue; for (const el of document.querySelectorAll('.rh .race *')) { if (!el.checkVisibility({ opacityProperty: true }) || !el.matches('.first *, .tools button, .hands .g > *, .bead > div, .tell, .dial .ring, .call *')) continue; const r = el.getBoundingClientRect(); if (r.width && a > r.left && a < r.right && b > r.top && b < r.bottom && !(el.matches('.dial .ring') && Math.hypot(a - r.left - r.width * 185 / 330, b - r.top - r.height * 141 / 318) > r.width * 137 / 330)) over.push(`${x} mm: ${el.className.baseVal ?? el.className}`); } }
          const [a, b] = on(here, 0, 0); return { x: +(a / innerWidth).toFixed(2), y: +(b / innerHeight).toFixed(2), mm: +mm.toFixed(1), over: [...new Set(over)] }; });
        at[name] = `${seen.x}, ${seen.y}`; if (name === 'middle') at.mm = seen.mm; covered.push(...seen.over.map((one) => `${name}, ${one}`)); assert.ok(seen.x > 0.12 && seen.x < 0.88, `pool at ${seen.x}`);
      }
      await page.hooks((p) => p.pause()); await page.settled(); await look('pause'); await page.hooks((p) => p.resume()); await until(page, 'running'); await until(page, 'done', 25); await run(page, 0.8); await page.settled(); await look('result');
      say(`${width}x${height}${font ? `, type ${font}` : ''}: pool at`, JSON.stringify(at), JSON.stringify(Object.fromEntries(Object.entries(wrong).filter(([, list]) => list.length)))); assert.deepEqual(covered, [], 'something lies over the bead'); for (const list of Object.values(wrong)) assert.deepEqual(list, []); assert.deepEqual(page.errors, []); await page.context().close();
    }
  },
  async budget(lab) {
    const page = await lab.open('room=0&project=none', {}), cdp = await page.context().newCDPSession(page); await cdp.send('Network.enable'); let bytes = 0; const files = [], names = new Map(); cdp.on('Network.responseReceived', (e) => names.set(e.requestId, e.response.url.split('/').pop().split('?')[0])); cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; files.push([e.encodedDataLength, names.get(e.requestId)]); });
    await page.waitForTimeout(500); bytes = 0; files.length = 0; await page.evaluate(() => window.__exp.play.open('weld')); await page.phase('start'); await page.waitForTimeout(600); const first = bytes, list = files.sort((a, b) => b[0] - a[0]).slice(0, 10).map(([n, f]) => `${f} ${Math.round(n / 1024)}`).join(', ');
    await page.hooks((p) => p.start({ countdown: false })); await page.phase('running'); await page.hooks((p) => { p.manual(true); p.bot(1); }); await run(page, 10);
    const drawn = await page.evaluate(() => { const { renderer: r, stage } = window.__exp.play.context; r.info.autoReset = false; r.info.reset(); r.render(stage.scene, stage.camera); const out = { calls: r.info.render.calls, triangles: r.info.render.triangles }; r.info.autoReset = true; return out; }); say(`first load ${Math.round(first / 1024)} KB (${list}); a picture ${JSON.stringify(drawn)}`);
    const left = []; for (let i = 0; i < 3; i++) { if (i) { await page.evaluate(() => window.__exp.play.open('weld')); await page.phase('start'); } await page.hooks((p) => { p.manual(false); p.close(); }); await page.phase('idle'); await page.waitForTimeout(300); left.push(await page.hooks((p) => JSON.stringify(p.memory))); } say('left three times', left.join(' ')); assert.ok(first < 2.5 * 1048576); assert.ok(drawn.triangles <= 180000 && drawn.calls <= 90, JSON.stringify(drawn)); for (const text of left.slice(1)) { const one = JSON.parse(text); assert.deepEqual(one.after, one.before); } // (the first play of all leaves one texture and one program of the frame's, whichever it is)
    assert.deepEqual(page.errors, []); await page.context().close();
  },
  // Frame times (only when asked for: other work on the computer makes them worse). The slowdown is the browser's own and slows the processor only, not the graphics.
  async speed(lab) {
    for (const [name, size, slow, most] of [['1440x900', {}, 1, 17.5], ['390x844 at 2x, four times slower', { width: 390, height: 844, touch: true, scale: 2 }, 4, 34]]) {
      const page = await lab.open(URL_, size), cdp = await page.context().newCDPSession(page); await page.phase('start'); if (slow > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow }); await page.hooks((p) => { p.start({ countdown: false }); p.bot(1); }); await page.waitForTimeout(3000); const seen = [];
      for (let i = 0; i < 2; i++) { await page.hooks((p) => p.resetFrames()); await page.waitForTimeout(8000); seen.push(await page.hooks((p) => { const f = p.frames(); return { phase: p.phase, count: f.count, p50: +f.p50.toFixed(1), p95: +f.p95.toFixed(1), worst: +f.max.toFixed(1), over34: f.over34, own: [f.work.p50, f.work.p95, f.work.max].map((v) => +v.toFixed(1)), scale: f.scale }; })); }
      say(name, JSON.stringify(seen)); assert.ok(Math.min(...seen.map((f) => f.p50)) <= most, 'too slow'); await page.context().close();
    }
  },
};
(async () => { let bad = 0; for (const [name, part] of Object.entries(parts)) { if (only ? only !== name : name === 'speed') continue; const lab = await bench(); try { await part(lab); say(`ok ${name}`); } catch (error) { bad++; say(`NOT OK ${name}:`, String(error.message).slice(0, 700)); } finally { await lab.close(); } } process.exitCode = bad ? 1 : 0; })();
