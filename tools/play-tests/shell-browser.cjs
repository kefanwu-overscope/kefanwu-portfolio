// The two example plays in one short headless Chrome run.   node tools/play-tests/shell-browser.cjs <folder for the pictures>
const { bench, AT } = require('./browser.cjs'), assert = require('node:assert/strict'), fs = require('node:fs');
const OUT = process.argv[2] || '.', ONLY = process.argv[3] || ''; // [part of a check's name, such as size]
fs.mkdirSync(OUT, { recursive: true });
const done = [], bad = [];
async function check(name, run) { if (!name.includes(ONLY)) return; try { const said = await run(); done.push(name); console.log(`ok   ${name}${said ? `: ${said}` : ''}`); } catch (error) { bad.push(name); console.log(`FAIL ${name}: ${String(error.stack || error).slice(0, 700)}`); } }
// What a first play may leave behind in a page (measured: three.js keeps these for itself). A second play leaves nothing more.
const bounded = ({ before, after }) => assert.ok(after.geometries <= before.geometries && after.textures - before.textures <= 2 && after.programs - before.programs <= 1, JSON.stringify({ before, after }));
const none = (list) => assert.deepEqual(list, []);

(async () => {
  const lab = await bench(), started = Date.now(); let page, hooks;
  const shot = (name) => page.screenshot({ path: `${OUT}/${name}.png` });
  try {
    const label = () => page.focused(), phase = () => hooks((p) => p.phase), words = (selector) => page.evaluate((one) => [...document.querySelectorAll(one)].filter((el) => el.checkVisibility()).map((el) => el.textContent.trim()).filter(Boolean).join(' | '), selector), result = async () => { await page.settled(); return [await words('.end .title .n > span'), await words('.end .new'), await words('.end .score > .print:last-child')].join('; '); };
    page = await lab.open('play=example&project=none&seed=7'); hooks = page.hooks;
    await check('desktop: the stage play opens from its address, at its start screen', async () => {
      await page.phase(['start', 'running', 'failed']); assert.equal(await phase(), 'start'); await page.settled(); none(await page.layout()); await shot('d1-start'); assert.equal(await label(), 'Start', 'the large button has the keys'); assert.match(await words('.start .name'), /^Hold it\s*in the air$/i); assert.equal(await words('.start .tile .best'), '', 'nobody has a best yet'); assert.deepEqual(await hooks((p) => [p.playing, p.state.time]), ['hold', 0]);
      return page.evaluate(() => { const s = getComputedStyle(document.querySelector('.rh .about')); return `${s.fontFamily} ${s.fontSize}`; });
    });
    await check('desktop: Enter starts it, three figures, then it runs', async () => {
      await page.keyboard.press('Enter'); await page.phase('countdown'); const seen = []; for (let i = 0; i < 40 && await phase() === 'countdown'; i++) { const on = await words('.call .big'); if (on && seen.at(-1) !== on) seen.push(on); if (i === 8) { await shot('d1-count'); } await page.waitForTimeout(40); }
      await page.phase('running'); assert.deepEqual(seen.filter((n) => n !== 'Go'), ['3', '2', '1']); assert.ok(await hooks((p) => p.state.time) < 0.3, 'the rules waited'); await page.settled(); none(await page.layout()); await shot('d1-run');
    });
    await check('desktop: P stops the clock, Resume counts down again, the button pauses too', async () => {
      await page.keyboard.press('p'); await page.phase('paused'); const a = await hooks((p) => p.state.time); await page.settled(); none(await page.layout()); await shot('d1-pause'); await page.waitForTimeout(200); assert.equal(await hooks((p) => p.state.time), a); assert.equal(await label(), 'Resume'); for (const [key, name] of [['ArrowDown', 'Start again'], ['ArrowUp', 'Resume']]) { await page.keyboard.press(key); assert.equal(await label(), name, 'the arrows go through the pause'); }
      await page.keyboard.press('Space'); await page.phase('countdown'); await page.phase('running'); assert.ok(await hooks((p) => p.state.time) >= a, 'it goes on where it stood'); await page.click(AT.pause); await page.phase('paused'); await page.keyboard.press('p'); await page.phase('running');
    });
    await check('desktop: Space blows, the wheel sets the power', async () => {
      const blow = await page.locator('.play-hud .act.main').boundingBox(); await page.mouse.move(blow.x + blow.width / 2, blow.y + blow.height / 2); await page.mouse.down(); await page.waitForTimeout(80); assert.ok(await hooks((p) => p.control('Blow').held), 'the mouse holds Blow'); await page.mouse.up(); assert.ok(!await hooks((p) => p.control('Blow').held));
      await page.mouse.move(720, 350); await page.keyboard.down('Space'); await page.waitForTimeout(450); const up = await hooks((p) => [p.state.height, p.control('Blow').held]); await page.keyboard.up('Space');
      await page.mouse.wheel(0, -300); await page.waitForTimeout(100); const after = await hooks((p) => [p.control('Power').value, p.control('Air').value, p.control('Blow').held, scrollY]);
      assert.ok(up[0] > 0.1 && up[1]); assert.ok(after[0] > 1); assert.equal(after[1], 'gusts'); assert.equal(after[2], false); assert.equal(after[3], 0);
    });
    await check('desktop: sound is off until it is asked for, and then runs', async () => { const at = () => hooks((p) => [p.context.audio.on, p.context.audio.running]); assert.deepEqual(await at(), [false, false]); await page.click(AT.sound); await page.waitForTimeout(250); assert.deepEqual(await at(), [true, true]); assert.ok(await hooks((p) => !!p.context.audio.tone())); await page.click(AT.sound); assert.deepEqual(await at(), [false, false]); });
    await check('desktop: dragging looks round', async () => { const at = () => hooks((p) => p.context.camera.position.x); const before = await at(); await page.mouse.move(700, 400); await page.mouse.down(); await page.mouse.move(560, 420, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(500); assert.ok(Math.abs(await at() - before) > 0.05); });
    await check('desktop: hidden, it stands still, and waits for its visitor', async () => {
      const hide = (v) => page.evaluate((v) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v), time = () => hooks((p) => p.state.time);
      await hide(true); const a = await time(); assert.equal(await phase(), 'paused'); await page.waitForTimeout(300); assert.equal(await time(), a); await hide(false); await page.waitForTimeout(200); assert.equal(await time(), a, 'nobody comes back into the middle of it'); await page.click(AT.main); await page.phase('running'); await page.waitForTimeout(150); assert.ok(await time() > a);
    });
    await check('desktop: time by hand, a bot, a result; a run by the bot is nobody\'s best', async () => {
      const run = await hooks((p) => { p.manual(true); p.start(); p.bot(1); let n = 0; while (!p.result && n++ < 3600) p.step(1 / 60, { draw: false }); p.step(1 / 60); const early = p.phase; p.step(0.7); return [p.result, early, p.phase, n]; }); assert.equal(run[0].ok, true); assert.deepEqual(run.slice(1, 3), ['running', 'done'], 'the last moment is seen first');
      assert.ok(await page.evaluate(() => document.querySelector('.play-hud').hasAttribute('data-guarded')), 'a finger still tapping presses nothing'); await hooks((p) => p.step(2)); await page.waitForTimeout(100); await page.settled(); none(await page.layout()); await shot('d2-result');
      assert.equal(await words('.end .title .n > span'), run[0].score.toLocaleString('en-US')); assert.equal(await label(), 'Play again'); assert.equal(await page.evaluate(() => localStorage.getItem('kw-arcade-best')), null); assert.equal(await hooks((p) => p.best()), null);
      await hooks((p) => { p.bot(null); p.manual(false); }); await page.click(AT.main); await page.phase('running'); return `held after ${run[0].seconds.toFixed(2)} s, ${run[0].score} points`;
    });
    await check('desktop: a visitor\'s own best is kept, shown, and beaten', async () => {
      const run = async (score) => { await hooks((p, score) => { if (p.phase !== 'running') p.start(); p.state.score = score; p.state.held = 4.99; p.state.height = 0.65; p.state.speed = 0; p.state.time = 39; }, score); await page.phase('done'); await page.waitForTimeout(300); return result(); };
      const first = await run(500), again = await run(300), better = await run(900); assert.match(first, /^5\d\d; First score; $/, 'a first score beats nobody'); assert.match(again, /^3\d\d; ; best 5\d\d$/); assert.match(better, /^9\d\d; New best; $/); assert.match(await page.said(), /^New best\. Score 9\d\d\. Your last best: 5\d\d\./); await page.settled(); await shot('d2-best');
      const kept = JSON.parse(await page.evaluate(() => localStorage.getItem('kw-arcade-best'))); assert.deepEqual(Object.keys(kept), ['example/hold']); assert.equal(kept['example/hold'], await hooks((p) => p.best()));
      // the plate is gone with the next run; and a run not carried through is nobody's best, however many points it has
      await hooks((p) => { p.start(); p.state.time = 39.99; p.state.held = 0; p.state.score = 5000; }); await page.phase('running'); assert.equal(await words('.new'), ''); await page.phase('done'); await page.waitForTimeout(300);
      const failed = await result(); assert.match(failed, /^5,0\d\d; ; $/); assert.deepEqual(JSON.parse(await page.evaluate(() => localStorage.getItem('kw-arcade-best'))), kept); return JSON.stringify([first, again, better, failed]);
    });
    await check('desktop: the other game: its own line, address and state; free, so without count and result', async () => {
      await page.click(AT.main); await page.phase('running'); await page.keyboard.press('p'); await page.phase('paused'); await page.click(AT.modes); await page.phase('start'); await page.click('.start .tile:nth-child(2)'); await page.settled(); none(await page.layout()); await shot('d3-mode'); assert.deepEqual(await hooks((p) => [p.playing, p.state.endless, p.modes(), p.best()]), ['free', true, ['hold', 'free'], null]); assert.match(await page.evaluate(() => location.search), /play=example&mode=free|mode=free/);
      assert.match(await page.textContent('.start .about'), /Nothing counts/); await page.click(AT.main); await page.phase('running'); assert.ok(!(await page.evaluate(() => window.__phases ?? [])).includes('countdown'), 'no count'); await page.waitForTimeout(250); assert.match(await page.figure(), /HEIGHT/); await page.settled(); none(await page.layout()); await shot('d3-free'); await page.keyboard.press('g'); assert.equal(await hooks((p) => p.control('Air').value), 'calm'); await page.keyboard.press('p'); await page.phase('paused'); await page.click(AT.modes); await page.phase('start'); await page.focus('.start .tile[aria-checked="true"]'); await page.keyboard.press('ArrowLeft'); assert.equal(await hooks((p) => p.playing), 'hold'); assert.ok(!(await page.evaluate(() => location.search)).includes('mode=')); await page.settled(); assert.match(await words('.start .tile .best'), /^Best 9\d\d$/);
    });
    await check('desktop: left alone the bot shows the game, silently; a key ends that', async () => {
      await page.waitForFunction(() => window.__exp.play.phase === 'attract', null, { timeout: 15000 }); await page.waitForTimeout(900); none(await page.layout()); await shot('d4-attract'); assert.ok(await hooks((p) => p.state.time) > 0.3); await hooks((p) => p.context.audio.set(true)); await page.waitForFunction(() => { const { audio } = window.__exp.play.context; return audio.running && audio.out.gain.value < 0.01; }, null, { timeout: 5000 }); /* the play's own sound shuts, however slow the sound thread is just now */ await hooks((p) => p.context.audio.set(false)); assert.equal(await page.textContent('.rh .auto'), 'Autopilot playing');
      await page.keyboard.press('w'); await page.phase('start'); assert.equal(await hooks((p) => p.state.time), 0); await hooks((p) => p.attract()); await page.phase('attract'); await page.mouse.click(720, 350); await page.phase('start');
    });
    await check('desktop: Tab goes round every button and every name is there', async () => {
      const names = []; await page.focus(AT.back); for (let i = 0; i < 12; i++) { const one = await label(); if (names.includes(one)) break; names.push(one); await page.keyboard.press('Tab'); } assert.ok(names.length >= 5 && names[0] === 'Back to Project Arcade' && names.includes('Open project') && names.includes('Start'), JSON.stringify(names));
      const bare = await page.evaluate(() => [...document.querySelectorAll('.play-hud button, .play-hud [role]')].filter((el) => el.checkVisibility() && !(el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.textContent.trim() || el.getAttribute('role') === 'status')).map((el) => el.className)); none(bare); return names.join(', ');
    });
    await check('desktop: the arrows choose a game and keep the keys on its tile, Enter there starts it', async () => {
      const at = () => page.evaluate(() => { const e = document.activeElement; return [e.getAttribute('role'), e.getAttribute('aria-checked'), e.dataset.value, window.__exp.play.context.mode]; }); await page.phase('start'); await page.focus('.play-hud .tile[aria-checked="true"]'); const first = await at(), seen = [];
      for (let k = 0; k < 4; k++) { await page.keyboard.press('ArrowRight'); await page.waitForFunction(() => document.activeElement?.dataset.value === window.__exp.play.context.mode); const one = await at(); assert.deepEqual(one.slice(0, 2), ['radio', 'true'], JSON.stringify(one)); assert.equal(one[2], one[3]); seen.push(one[2]); if (one[2] === first[2]) break; }
      assert.equal(seen.at(-1), first[2]); assert.ok(seen.length > 1); await page.keyboard.press('Enter'); await page.waitForFunction(() => ['countdown', 'running'].includes(window.__exp.play.phase)); return seen.join(', ');
    });
    await check('desktop: Escape pauses, a second Escape leaves, the address is clean, the memory is back', async () => { await page.phase('running'); await page.keyboard.press('Escape'); await page.phase('paused'); await page.keyboard.press('Escape'); await page.phase('idle'); await page.waitForSelector('.play-hud', { state: 'detached' }); const [search, memory, hud] = await page.evaluate(() => [location.search, window.__exp.play.memory, !!document.querySelector('.play-hud')]); assert.ok(!search.includes('play=')); assert.equal(hud, false); bounded(memory); return JSON.stringify(memory); });
    await check('desktop: the browser\'s Back leaves, Forward opens again, and the memory does not grow', async () => {
      await page.waitForTimeout(300); await page.evaluate(() => { document.querySelector('.play-hud') || [...document.querySelectorAll('#lab-list button')].find((b) => b.textContent.includes('(example')).click(); }); await page.playing();
      await page.goBack(); await page.phase('idle'); const one = await hooks((p) => p.memory); await page.goForward(); await page.playing(); await page.waitForTimeout(200); await page.click(AT.back); await page.phase('idle'); const two = await hooks((p) => p.memory);
      assert.ok(two.same, JSON.stringify([one, two])); assert.deepEqual(two.after, one.after); return JSON.stringify(two.after);
    });
    await check('desktop: ten times there and back leave no node, no listener and no sheet behind', async () => {
      const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable'); await cdp.send('HeapProfiler.enable'); if (await phase() !== 'idle') { await page.out(); }
      const count = async () => { await page.waitForSelector('.play-hud', { state: 'detached' }); await page.waitForTimeout(300); for (let k = 0; k < 3; k++) await cdp.send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((one) => [one.name, one.value])); return [m.Nodes, m.JSEventListeners, await page.evaluate(() => document.styleSheets.length)]; };
      const go = async (k) => { await hooks((p) => { p.open('example'); }); await page.phase('start'); await page.click(AT.main); await page.phase('countdown'); if (k % 2) await page.phase('running'); await page.waitForTimeout(150); if (k % 3 === 0) await page.click(AT.back); else await page.out(); };
      await go(1); await go(2); const a = await count(); for (let k = 0; k < 10; k++) await go(k); const b = await count(); assert.ok(b[0] <= a[0] + 40 && b[1] <= a[1] && b[2] === a[2], JSON.stringify([a, b])); return JSON.stringify([a, b]); // (a paused animation that nobody cancels holds its node and the whole interface with it)
    });
    await check('desktop: no error on the page', async () => none(page.errors)); await page.context().close();

    page = await lab.open('project=none&play=room-example'); hooks = page.hooks;
    await check('room: it walks up to the exhibit', async () => { await page.phase(['start', 'failed']); await page.settled(); none(await page.layout()); await shot('r1-room'); await page.playing(); await page.settled(); none(await page.layout()); await shot('r1-room-run'); });
    await check('room: the exhibit turns, a mark stays, the stage and back', async () => {
      await page.keyboard.down('ArrowRight'); await page.waitForTimeout(400); await page.keyboard.up('ArrowRight'); await page.keyboard.press('Space'); await page.waitForTimeout(150); const state = await hooks((p) => p.state); assert.ok(state.turn > 5 && state.marks === 1, JSON.stringify(state));
      await hooks((p) => p.control('Place').set('stage')); await page.waitForFunction(() => window.__exp.play.view === 'stage'); await page.waitForTimeout(350); await shot('r2-stage'); await hooks((p) => p.control('Place').set('room')); await page.waitForFunction(() => window.__exp.play.view === 'room'); await page.waitForTimeout(350);
      await page.keyboard.press('Space'); await page.waitForTimeout(80); await page.keyboard.press('Space'); await page.phase('done'); await page.waitForTimeout(1300); await page.settled(); none(await page.layout()); await shot('r3-result');
    });
    await check('room: a thing hidden for the play comes back', async () => { await hooks((p) => { const { room } = p.context; window.__root = room.exhibit.root; room.hide(window.__root); }); assert.equal(await page.evaluate(() => window.__root.visible), false); });
    await check('room: Back returns the visitor to where they stood', async () => { await page.click(AT.back); await page.phase('idle'); const [where, memory] = await page.evaluate(() => [window.__exp.camera.position.toArray(), window.__exp.play.memory]); assert.equal(await page.evaluate(() => window.__root.visible), true); assert.ok(Math.hypot(where[0] - 1.55, where[1] - 1.58, where[2] - 2.6) < 0.02, String(where)); await page.waitForTimeout(300); await shot('r4-back');
      // (the first visit may begin before the room was drawn at all, so what counts is a second one: it leaves nothing)
      await hooks((p) => { p.open('room-example'); }); await page.playing(); await page.waitForTimeout(200); await page.click(AT.back); await page.phase('idle'); const again = await hooks((p) => p.memory); assert.ok(again.same && again.before.programs > 0, JSON.stringify([memory, again])); return JSON.stringify(again.after);
    });
    await check('room: no error on the page', async () => none(page.errors)); await page.context().close();

    page = await lab.open('play=room-example&project=none&reduced=1'); hooks = page.hooks;
    await check('reduced motion: the camera is there at once, the play runs, the bot waits to be asked', async () => { await page.playing(false); const [near, at] = await page.evaluate(() => { const c = window.__exp.play.context; return [c.camera.position.distanceTo(c.room.exhibit.center), c.reducedMotion]; }); assert.ok(at && near < 1.6, String(near)); none(page.errors); }); await page.context().close();
    page = await lab.open('play=missing&project=none');
    await check('a play that cannot be fetched says so, and leads back', async () => { await page.phase('failed'); await page.waitForTimeout(900); none(await page.layout()); await shot('f1-failed'); assert.match(await words('.pause h2'), /^Out of order$/i); assert.equal(await label(), 'Try again'); await page.click(AT.main); await page.waitForTimeout(400); await page.phase('failed'); await page.waitForTimeout(700); await page.click(AT.back); await page.phase('idle'); }); await page.context().close();

    // The complete minimal play of the README, taken from the page as it is written there and served in place of the missing one.
    const blocks = fs.readFileSync(`${__dirname}/../studio-play-20270119/README.md`, 'utf8').split('## What a play returns')[0].split(/`play\/20270203\/tap(?:-core)?\.js`/).slice(1).map((part) => part.split('\n').filter((l) => l.startsWith('    ')).map((l) => l.slice(4)).join('\n'));
    page = await lab.open('project=none', {}, async (one) => { await one.route('**/example/not-there.js', (route) => route.fulfill({ contentType: 'text/javascript', body: blocks[1] })); await one.route('**/example/tap-core.js', (route) => route.fulfill({ contentType: 'text/javascript', body: blocks[0] })); }); hooks = page.hooks;
    await check('the README\'s minimal play runs as printed', async () => { assert.equal(blocks.length, 2); await page.phase('idle'); await hooks((p) => { p.open('missing'); }); await page.playing(); const result = await hooks((p) => { p.manual(true); p.bot(1); p.step(6); return p.result; }); assert.ok(result?.ok, JSON.stringify(result)); await shot('t1-readme'); none(page.errors); }); await page.context().close();

    // the same play as a free one: nothing to win, one game, so no start screen; P is then its own key
    const loose = [blocks[0].replace('score: 0, ', '').replace(/ state\.score = [^\n]*/, '').replace(/result = [^\n]*/, 'result = () => null;'), blocks[1].replace('    core,\n', "    core, free: true, attract: false,\n").replace(/    (display|react|outcome):[^\n]*\n/g, '').replace("  return {\n", "  ctx.input.on('key', (code) => { window.__heard = [...(window.__heard || []), code]; });\n  return {\n")];
    page = await lab.open('project=none', {}, async (one) => { await one.route('**/example/not-there.js', (route) => route.fulfill({ contentType: 'text/javascript', body: loose[1] })); await one.route('**/example/tap-core.js', (route) => route.fulfill({ contentType: 'text/javascript', body: loose[0] })); }); hooks = page.hooks;
    await check('a free play with one game runs from the first moment, without figure, pause and result', async () => {
      await page.phase('idle'); await hooks((p) => { window.__phases = []; const seen = () => { const now = window.__exp.play.phase; if (window.__phases.at(-1) !== now) window.__phases.push(now); requestAnimationFrame(seen); }; seen(); p.open('missing'); }); await page.phase('running'); await page.waitForTimeout(700); await page.settled(); none(await page.layout()); await shot('t2-free');
      assert.deepEqual(await page.evaluate(() => window.__phases.filter((one) => ['start', 'countdown', 'attract'].includes(one))), []); await page.keyboard.press('p'); await page.waitForTimeout(100); assert.equal(await hooks((p) => p.phase), 'running'); assert.deepEqual(await page.evaluate(() => window.__heard), ['KeyP']);
      assert.deepEqual(await page.evaluate(() => ['.tools [data-do=pause]', '.rh .first .main', '.begin'].map((one) => { const el = document.querySelector(one); return !!el && el.checkVisibility({ visibilityProperty: true }); })), [false, false, false]);
      const time = () => hooks((p) => p.state.time), a = await time(); await page.waitForTimeout(200); assert.ok(await time() > a); await page.out(); none(page.errors);
    }); await page.context().close();

    page = await lab.open('play=example&project=none&seed=7&room=0', {}, (one) => one.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError'); } }); })); hooks = page.hooks;
    await check('without a store the best lasts as long as the page', async () => {
      const run = async (score) => { await hooks((p, score) => { p.start(); p.state.score = score; p.state.held = 4.99; p.state.height = 0.65; p.state.speed = 0; p.state.time = 39; }, score); await page.phase('done'); await page.waitForTimeout(300); return result(); };
      await page.phase('start'); await page.click(AT.sound); const said = [await run(500), await run(300)]; assert.match(said[1], /best 5\d\d/); none(page.errors); return JSON.stringify(said);
    }); await page.context().close();

    page = await lab.open('play=example&project=none&seed=7&room=0', { still: true }); hooks = page.hooks;
    await check('reduced motion: the bot does not begin by itself, and nothing of the interface moves', async () => {
      // (short fades are allowed: whatever travels, turns or grows is not)
      const moving = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState !== 'finished' && a.effect.getKeyframes().some((k) => ['transform', 'translate', 'scale', 'rotate', 'top', 'left', 'width', 'height'].some((one) => one in k && k[one] !== 'none'))).map((a) => `${a.effect.target?.className} ${a.transitionProperty || a.animationName || ''}`));
      await page.phase('start'); await page.waitForTimeout(7500); assert.equal(await hooks((p) => p.phase), 'start'); none(await moving());
      await page.keyboard.press('Enter'); await page.phase('countdown'); for (let i = 0; i < 12; i++) { none(await moving()); await page.waitForTimeout(80); } await page.phase('running'); none(await moving()); await page.settled(); none(await page.layout()); none(page.errors);
    }); await page.context().close();

    page = await lab.open('play=example&project=none&seed=7&room=0', { width: 390, height: 844, touch: true, scale: 2 }); hooks = page.hooks;
    await check('phone: it opens, and starts by a finger', async () => { await page.phase(['start', 'failed']); await page.settled(); none(await page.layout()); await shot('p0-start'); await page.tap(AT.main); await page.phase('countdown'); await page.phase('running'); await page.settled(); none(await page.layout()); await shot('p1-run'); });
    await check('phone: a finger is told no key', async () => {
      const keys = () => page.evaluate(() => [...document.querySelectorAll('.rh .key, .rh .keys, .rh .keys2, .rh .act kbd')].filter((el) => el.checkVisibility()).map((el) => el.textContent.trim())); none(await keys()); assert.equal(await hooks((p) => p.context.input.by), 'touch');
      await page.keyboard.press('Tab'); assert.equal(await hooks((p) => p.context.input.by), 'keys'); await page.touchscreen.tap(195, 330); assert.equal(await hooks((p) => p.context.input.by), 'touch'); none(await keys());
      await hooks((p) => p.pause()); await page.settled(); none(await keys()); none(await page.evaluate(() => [...document.querySelectorAll('.pause .item small')].filter((el) => el.checkVisibility() && /^[A-Z]$/.test(el.textContent.trim())).map((el) => el.textContent))); await page.tap(AT.main); await page.phase('running');
    });
    await check('phone: three fingers at once', async () => {
      const cdp = await page.context().newCDPSession(page), box = async (selector) => { const b = await page.locator(selector).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
      const blow = await box('.play-hud .act.main'), power = await box('.play-hud .fader'), before = await hooks((p) => p.control('Power').value), touch = (list) => list.map((one, id) => ({ x: one.x, y: one.y, id }));
      await page.evaluate(() => { window.__seen = []; for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'lostpointercapture']) addEventListener(type, (e) => __seen.push(`${type} ${e.pointerId} ${e.target.className} ${Math.round(e.clientX)},${Math.round(e.clientY)}`), true); });
      const at = [{ x: 200, y: 260 }, blow, power]; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touch(at.slice(0, 1)) }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touch(at.slice(0, 2)) }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touch(at) });
      for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: touch([{ x: 200 - 12 * i, y: 260 }, blow, { x: power.x, y: power.y - 10 * i }]) }); await page.waitForTimeout(40); }
      const held = await hooks((p) => [p.control('Blow').held, p.control('Power').held, p.control('Power').value, p.context.input.pointers.size, p.state.height, scrollY]); await shot('p2-three');
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(60); const free = await hooks((p) => [p.control('Blow').held, p.control('Power').held, p.context.input.pointers.size]);
      assert.ok(held[0] && held[1] && held[3] === 1, `${held} | ${JSON.stringify(blow)} ${(await page.evaluate(() => __seen)).join(' | ')}`); assert.ok(held[2] > before + 0.05); assert.ok(held[4] > 0.05); assert.equal(held[5], 0); assert.deepEqual(free, [false, false, 0]);
    });
    for (const [name, width, height] of [['p3-landscape', 844, 390], ['p4-small', 320, 568]]) await check(`phone: ${width} x ${height}, turned while playing`, async () => { await page.setViewportSize({ width, height }); await page.waitForTimeout(450); await shot(name); none(await page.layout()); });
    await check('phone: the result on 320 x 568', async () => { await hooks((p) => { p.manual(true); p.bot(1); let n = 0; while (p.phase !== 'done' && n++ < 60) p.step(1, { draw: false }); p.step(2); }); await page.waitForTimeout(100); await page.settled(); await shot('p5-result'); none(await page.layout());
      for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) { await page.setViewportSize({ width, height }); await page.waitForTimeout(300); const lines = await page.evaluate(() => { const range = document.createRange(); return [...document.querySelectorAll('.end .again button')].filter((el) => el.checkVisibility()).map((el) => { range.selectNodeContents(el); return [el.textContent.trim(), new Set([...range.getClientRects()].filter((r) => r.width > 2 && r.height > 9).map((r) => Math.round((r.top + r.bottom) / 14))).size]; }); });
        assert.ok(lines.some(([name]) => /back to the arcade/i.test(name)), JSON.stringify(lines)); assert.ok(lines.every(([, n]) => n === 1), `${width} x ${height}: ${JSON.stringify(lines)}`); } await page.setViewportSize({ width: 320, height: 568 }); });
    await check('phone: another game of the same play from the result', async () => { await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(300); await page.tap(AT.modes); await page.phase('start'); await page.settled(); none(await page.layout()); });
    await check('phone: Open project names the project', async () => { await page.tap(AT.project); await page.phase('idle'); const [project, memory] = await page.evaluate(() => [window.__lab.project, window.__exp.play.memory]); assert.equal(project, 'brakeSim'); bounded(memory); return JSON.stringify([memory, await page.evaluate(() => window.__exp.renderer.info.programs.map((p) => p.name))]); });
    await check('phone: no error on the page', async () => none(page.errors)); await page.context().close();

    // every state at every size
    for (const [name, width, height, more] of [['1440x900', 1440, 900, {}], ['1280x720', 1280, 720, {}], ['1024x768', 1024, 768, {}], ['768x1024', 768, 1024, { touch: true, scale: 2 }], ['390x844', 390, 844, { touch: true, scale: 2 }], ['360x640', 360, 640, { touch: true, scale: 2 }], ['844x390', 844, 390, { touch: true, scale: 2 }], ['320x568', 320, 568, { touch: true, scale: 2 }], ['zoom-200-of-1440x900', 720, 450, { scale: 2 }], ['zoom-200-of-1280x720', 640, 360, { scale: 2 }], ['type-200', 1440, 900, { font: 32 }], ['forced-colours', 1280, 720, { forced: true }]]) {
      page = await lab.open('play=example&project=none&seed=7&room=0', { width, height, ...more }); hooks = page.hooks;
      await check(`size ${name}: start, count, playing, pause, result`, async () => {
        const wrong = [], look = async (state, held) => { if (!held) await page.settled(); await page.waitForTimeout(60); wrong.push(...(await page.layout()).map((one) => `${state}: ${one}`)); await shot(`s-${name}-${state}`); };
        await page.phase(['start', 'failed']); await look('start'); await hooks((p) => p.start({ countdown: true })); await page.waitForTimeout(500); await hooks((p) => p.manual(true)); await look('count', true);
        await hooks((p) => { for (let n = 0; p.phase === 'countdown' && n < 300; n++) p.step(1 / 60); for (let n = 0; n < 16; n++) p.step(1 / 60); }); assert.equal(await page.textContent('.rh .call .big'), 'Go'); await look('go', true); await hooks((p) => { p.manual(false); p.start(); p.bot(0.9); }); await page.waitForTimeout(1500); await look('play');
        await hooks((p) => { p.start(); p.bot(0.9); }); await page.waitForTimeout(900); await hooks((p) => p.pause()); assert.equal(await phase(), 'paused'); await look('pause'); await hooks((p) => { p.start(); p.best(400); p.manual(true); p.bot(1); let n = 0; while (p.phase !== 'done' && n++ < 100) p.step(0.5, { draw: false }); p.step(2); p.manual(false); }); await look('result'); await hooks((p) => { p.bot(null); return p.mode('free'); }); await look('free-start'); await hooks((p) => p.start()); await look('free-play'); none(wrong); none(page.errors);
      }); await page.context().close();
    }
  } finally { await lab.close(); }
  console.log(`${done.length} ok, ${bad.length} failed, ${((Date.now() - started) / 1000).toFixed(0)} s`); process.exitCode = bad.length ? 1 : 0;
})();
