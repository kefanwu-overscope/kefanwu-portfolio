// Every game with its piece, in the frame, in headless Chrome, in real time and played by its own bot: nothing is fetched before a touch or while Sound is off, the base sounds, the second layer opens by
// the game's own line, the moods change, a pause and a hidden page are silent, the ending comes, leaving shuts everything. And how loud the game and its music are (LUFS, before the limiter).
//   node tools/play-tests/music-games.cjs [key,key:phone,...] [file for the figures.json]        about ten minutes for all ten (and two of them once more at a phone's size)
const { bench } = require('./browser.cjs'), fs = require('node:fs');
const GAMES = { brakeSim: 0.9, javelin: 0.9, jacket: 0.6, lineFollower: 0.7, carbonSeat: 0.6, materialTest: 0.7, weld: 0.95, scanner: 0.8, vineRobot: 0.8, education: 0.9 }, OTHERS = { drive: 0.9, steering: 0.9, pool: 0.9 }; // (OTHERS: only when named)
const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : [...Object.keys(GAMES), 'jacket:phone', 'lineFollower:phone'], out = process.argv[3], found = {};

// in the page, before anything of ours: Sound on without anybody having touched the page, and what the music does, ten times a second
const WATCH = () => {
  let told = false, since = 0; const rows = window.__rows = [];
  setInterval(() => {
    const p = window.__exp?.play, m = p?.context?.music; if (!m) return;
    if (!told && p.phase === 'start') { if (!since) { since = performance.now(); p.context.act.sound(true); } else if (performance.now() - since > 2000) { told = true; console.log(`QUIET ${JSON.stringify({ touched: navigator.userActivation.hasBeenActive, on: p.context.audio.on })}`); } }
    const s = m.state, drive = Object.entries(s.layers).filter(([name, one]) => /drive$/.test(name) && one.goal).reduce((sum, [, one]) => Math.max(sum, one.goal), 0);
    rows.push({ t: +(performance.now() / 1000).toFixed(2), phase: p.phase, heat: s.heat, mood: s.mood, base: s.layers.base?.pieces || 0, goal: s.layers.base?.goal || 0, drive, ending: s.ending, stopped: s.stopped, duck: +(m.nodes?.duck.gain.value ?? 1).toFixed(2), music: window.__ears?.music.now ?? null, game: window.__ears?.game.now ?? null, step: p.phase === 'running' && p.state?.packets ? window.__kitWork?.(p.state) : undefined });
  }, 100);
};
// the loudness of tenths of a second, weighted as BS.1770 asks (its two filters, by the browser's own)
const EARS = async () => {
  const { audio, music } = window.__exp.play.context, { context } = audio, code = 'registerProcessor("ear", class extends AudioWorkletProcessor { constructor() { super(); this.e = 0; this.n = 0; } process([input]) { for (const c of input) for (const v of c) this.e += v * v; this.n += 128; if (this.n >= sampleRate / 10) { this.port.postMessage(this.e / this.n); this.e = this.n = 0; } return true; } });';
  await context.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))); const ears = {};
  for (const [name, node] of [['music', music.nodes?.gate], ['game', audio.out]]) { const one = ears[name] = { now: null, list: [], on: false }; if (!node) continue; const shelf = context.createBiquadFilter(), low = context.createBiquadFilter(), ear = new AudioWorkletNode(context, 'ear', { numberOfOutputs: 0 }); shelf.type = 'highshelf'; shelf.frequency.value = 1682; shelf.gain.value = 4; low.type = 'highpass'; low.frequency.value = 38; low.Q.value = -6; node.connect(shelf).connect(low).connect(ear); ear.port.onmessage = ({ data }) => { one.now = +(-0.691 + 10 * Math.log10(Math.max(1e-12, data))).toFixed(1); if (window.__exp.play?.phase === 'running') one.list.push(data); }; }
  window.__ears = ears; if (window.__exp.play.key === 'education' || window.__kit) window.__kitWork = (await import('/play/20270203/kit-core.js')).work;
};
const loud = (list) => { const l = (z) => -0.691 + 10 * Math.log10(Math.max(z, 1e-12)), mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), four = list.slice(3).map((_, i) => mean(list.slice(i, i + 4))).filter((z) => l(z) > -70), gate = l(mean(four)) - 10; return four.length ? +l(mean(four.filter((z) => l(z) > gate))).toFixed(1) : null; };

(async () => {
  const lab = await bench(); let failed = 0;
  try {
    for (const name of only) {
      const [key, size] = name.split(':'), wrong = [], check = (is, what) => { if (!is) wrong.push(what); }, asked = [], told = {}, skilled = GAMES[key] ?? OTHERS[key]; let quiet = null, page = null;
      try {
        page = await lab.open(`play=${key}&seed=4&project=none&room=0${size ? '&low=1' : ''}`, size ? { width: 390, height: 844, touch: true, scale: 2 } : {}, async (one) => {
          one.on('request', (r) => { if (/\/assets\/play\/\d+\/(music|loops)\//.test(r.url())) asked.push(r.url().split('/').pop()); }); one.on('console', (m) => { if (m.text().startsWith('QUIET ')) quiet = JSON.parse(m.text().slice(6)); }); await one.addInitScript(WATCH);
        });
        // nobody has touched the page (nothing is asked of it either: a question of the test counts as a touch)
        for (let i = 0; i < 600 && !quiet; i++) await new Promise((r) => setTimeout(r, 100)); check(quiet && !quiet.touched && quiet.on, `the first look: ${JSON.stringify(quiet)}`); check(!asked.length, `asked before a touch: ${asked}`);
        // Sound off, touched and played: no request
        await page.hooks((p, skill) => { p.context.act.sound(false); p.bot(skill); }, skilled); if (size) await page.touchscreen.tap(195, 300); else await page.keyboard.press('Shift');
        await page.phase(['start', 'countdown', 'running']); if (await page.hooks((p) => p.phase) === 'start') await page.hooks((p) => p.start({ countdown: false })); await page.phase('running'); await page.waitForTimeout(1500); check(!asked.length, `asked while Sound is off: ${asked}`);
        await page.keyboard.press('p'); await page.phase('paused'); await page.hooks((p) => { p.context.act.menu(); }); await page.phase('start');
        // Sound on, and a whole game
        const button = page.locator('[data-do="sound"]:visible').first(); if (await button.count()) await (size ? button.tap() : button.click()); if (!await page.hooks((p) => p.context.audio.on)) await page.hooks((p) => { p.context.act.sound(true); });
        await page.waitForTimeout(1200); if (key === 'education') check(!asked.length, `the bench is not open yet: ${asked}`); else { check(asked.length > 0, 'nothing asked for'); await page.waitForFunction(() => window.__rows.at(-1).base > 0).catch(() => check(false, 'no base on the start screen')); }
        const from = await page.evaluate(() => window.__rows.length); await page.hooks((p, skill) => { p.bot(skill); p.start({ countdown: true }); }, skilled); await page.phase('running'); await page.waitForFunction(() => window.__exp.play.context.music.nodes); await page.evaluate(EARS); await page.waitForTimeout(7000);
        const before = await page.evaluate(() => window.__rows.at(-1)); check(before.base > 0 && before.music > -60, `it does not play: ${JSON.stringify(before)}`);
        await page.keyboard.press('p'); await page.phase('paused'); await page.waitForTimeout(900); told.paused = await page.evaluate(() => [window.__ears.music.now, window.__ears.game.now]); check(told.paused[0] < -65, `music in the pause: ${told.paused}`);
        const hide = (v) => page.evaluate((v) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v), state = () => page.hooks((p) => p.context.audio.context.state);
        await page.hooks((p) => { p.resume({ countdown: false }); }); await page.phase('running'); await page.waitForTimeout(600); await hide(true); await page.waitForTimeout(500); told.hidden = await state(); check(told.hidden === 'suspended', `hidden page: ${told.hidden}`); await hide(false); await page.waitForTimeout(400);
        if (await page.hooks((p) => p.phase) === 'paused') await page.hooks((p) => { p.resume({ countdown: false }); }); await page.phase('running');
        await page.waitForFunction(() => window.__exp.play.phase === 'done', null, { timeout: 260000 }); await page.waitForTimeout(3000);
        const all = await page.evaluate((from) => ({ rows: window.__rows.slice(from), music: window.__ears.music.list, game: window.__ears.game.list, result: window.__exp.play.result, asked: null }), from), run = all.rows.filter((r) => r.phase === 'running'), share = (f) => Math.round(100 * run.filter(f).length / run.length), turns = run.reduce((n, r, i) => n + (i && (r.drive > 0.6) !== (run[i - 1].drive > 0.6) ? 1 : 0), 0);
        Object.assign(told, { seconds: Math.round(run.length / 10), heat: [Math.min(...run.map((r) => r.heat)), Math.max(...run.map((r) => r.heat))].map((v) => +v.toFixed(2)), layer: `open ${share((r) => r.drive > 0.6)} %, shut ${share((r) => r.drive < 0.35)} %, ${turns} turns`, moods: [...new Set(run.map((r) => r.mood).filter(Boolean))], ducked: share((r) => r.duck < 0.9), silent: run.some((r) => r.duck < 0.05), ending: all.rows.some((r) => r.ending), won: all.result?.ok ?? null, loud: { game: loud(all.game), music: loud(all.music) }, files: new Set(asked).size });
        check(['drive', 'steering'].includes(key) || Math.max(...run.map((r) => r.drive)) > 0.6, 'the second layer never opens'); if (key === 'jacket') check(told.moods.length === 3, `moods: ${told.moods}`); if (key === 'materialTest') check(told.silent && told.ducked > 15, 'no silence at the snap, or it does not give way');
        if (key === 'education') { const at = (f) => run.filter((r) => r.step && f(r.step)), late = at((w) => ['tune', 'ready', 'done'].includes(w)); told.steps = [...new Set(run.map((r) => r.step))]; check(at((w) => !['tune', 'ready', 'done'].includes(w)).every((r) => !r.stopped), 'silent while it is built'); check(late.length > 20 && late.slice(1).every((r) => r.stopped) && late.slice(18).every((r) => r.music < -60), `sounds when it can be played: ${JSON.stringify(late.slice(18).find((r) => !(r.music < -60)))}`); check(!told.ending, 'an ending'); } else check(told.ending, 'no ending');
        await page.evaluate(() => { window.__left = window.__exp.play.context.audio.context; void window.__exp.play.close(); }); await page.waitForFunction(() => window.__left.state === 'closed').catch(() => check(false, 'it goes on after leaving'));
      } catch (error) { wrong.push(String(error.message).slice(0, 300)); }
      const errors = (page?.errors || []).filter((line) => !/AudioContext was not allowed to start/.test(line)); check(!errors.length, errors.slice(0, 3).join(' | ')); await page?.context().close(); if (wrong.length) failed++;
      found[name] = { ...told, wrong }; console.log(`${wrong.length ? 'FAIL' : 'ok  '} ${name} ${JSON.stringify(told)}${wrong.map((w) => `\n       ${w}`).join('')}`);
    }
  } finally { await lab.close(); if (out) fs.writeFileSync(out, JSON.stringify(found, null, 1)); }
  if (failed) process.exitCode = 1;
})().catch((error) => { console.error(error); process.exitCode = 1; });
