// The music's player in Chrome (play/20270119/music.js), with noise in place of music (music-tones.mjs).   node tools/play-tests/music-browser.cjs [group] [folder for music.json]
//   seam    worked out sample by sample, without a loudspeaker: five rounds of one loop are the file and nothing else, at 48000 and at 44100
//   step    layers called late, moods, the switch, a new go: all still in step after five rounds
//   soft    nothing clicks: a low tone, and everything a game and its visitor can do with it
//   switch  every game that has music shows its switch in the pause, whoever draws that pause, the switch works, and no row lies on another thing (both ways round on a phone)
//   frame   in the frame, as it runs: nothing asked for before the first touch, start, pause, hidden page, Sound, Music, the result, leaving, saving data, offline
const { bench, ROOT } = require('./browser.cjs'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2] : null, out = process.argv[3], found = {}, wants = (group) => !only || only === group;
const say = (line) => console.log(line);

// in the page: the real player on a context that is worked out, not heard. todo: [[second, function(music)], ...]
const LAB = `
  window.offline = async ({ rate, seconds, todo = {}, tap = 'level', set = 'test', first = null }) => {
    const { createMusic } = await import('/play/20270119/music.js'), context = new OfflineAudioContext(2, Math.round(seconds * rate), rate);
    const audio = { on: true, running: true, context, ready: (f) => f(audio), join: (node) => { if (tap === 'gate') node.connect(context.destination); }, listen() {} };
    const music = createMusic({ audio, folder: new URL('/music-test/', location.href), awake: () => true, may: () => true, saves: () => false, clockwork: false }); music.use({ set, first }); window.offlineMusic = music;
    const calm = async () => { for (let i = 0; i < 6; i++) { await music.idle(); await new Promise((r) => setTimeout(r)); } }, act = async (t) => { for (const what of todo[t] || []) { const [name, ...given] = what; if (name === 'sound') audio.on = given[0]; else music[name](...given); } music.pump(); await calm(); };
    await act(0); await calm(); if (tap === 'level') music.nodes.level.connect(context.destination);
    const most = []; for (let t = 0.25; t < seconds; t += 0.25) { const at = t; context.suspend(at).then(async () => { await act(at); most.push(music.memory.live); void context.resume(); }); }
    const sound = await context.startRendering(); return { music, sound, clock: music.clock, most, context };
  };
  // where the first beat really lies in a decoded file: the lag (in samples) at which it is most like the original
  window.lagOf = (decoded, original, at, reach = 3000, wide = 4800) => { let best = [Infinity, 0]; for (let lag = -reach; lag <= reach; lag++) { let e = 0; for (let i = 0; i < wide && e < best[0]; i += 3) { const d = decoded[at + lag + i] - original[i]; e += d * d; } if (e < best[0]) best = [e, lag]; } return best[1]; };
  window.whole = async (file, rate) => { const c = new OfflineAudioContext(1, 1, rate); return c.decodeAudioData(await (await fetch('/music-test/' + file)).arrayBuffer()); };
`;
async function open(lab, folder, query = 'room=0', size = {}, before = null) {
  return lab.open(query, size, async (page) => { await page.route('**/music-test/**', (route) => { const file = path.join(folder, path.basename(new URL(route.request().url()).pathname)); return fs.existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404 }); }); await before?.(page); });
}

// ---- the frame's own life, on the example game, in real time
async function frame(lab, folder, list) {
  const told = found.frame = {}, asked = [], note = (name, value) => { told[name] = value; say(`frame ${name}: ${JSON.stringify(value)}`); };
  const opened = (query = '', before = null, gone = false) => { asked.length = 0; return lab.open(`play=example&project=none&seed=7${query}`, {}, async (page) => {
    await page.route('**/play/20270119/names.js', async (route) => { const answer = await route.fetch(), text = await answer.text(); await route.fulfill({ response: answer, body: text.replace(/export const MUSIC = \{/, "export const MUSIC = { example: 'test',") }); });
    await page.route('**/assets/play/20270127/loops/**', (route) => { const name = path.basename(new URL(route.request().url()).pathname), file = path.join(folder, name); asked.push(name); return !gone && fs.existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404 }); }); await page.addInitScript(() => { const { connect } = AudioNode.prototype; AudioNode.prototype.connect = function (to, ...rest) { if (to === this.context.destination) window.__last = this; return connect.call(this, to, ...rest); }; }); await before?.(page); }); };
  const music = (page, fn, value) => page.evaluate(`(${fn})(window.__exp.play.context.music, window.__exp.play, ${JSON.stringify(value ?? null)})`), until = (page, fn, value) => page.waitForFunction(`(${fn})(window.__exp.play.context.music, window.__exp.play, ${JSON.stringify(value ?? null)})`);
  const wait = (page, seconds) => page.waitForTimeout(seconds * 1000), files = [`${list.set}.json`, 'test-base.mp3', 'test-beat.mp3', 'test-cold.mp3', 'test-hot.mp3', 'test-drive.mp3', 'test-won.mp3', 'test-lost.mp3'];
  // how loud the music is where it leaves (after its switch), over the last 43 ms; 'all': what reaches the loudspeaker
  const EAR = `window.ear = (m) => { const gate = m === 'all' ? window.__last : m.nodes.gate; const ears = window.__ears ??= new Map(); if (!ears.has(gate)) { const node = gate.context.createAnalyser(); node.fftSize = 2048; gate.connect(node); ears.set(gate, { node, data: new Float32Array(2048) }); } const { node, data } = ears.get(gate); node.getFloatTimeDomainData(data); let e = 0; for (const x of data) e += x * x; return Math.sqrt(e / data.length); };`;

  let page = await opened(); await page.phase('start'); await wait(page, 1.2); assert.deepEqual(asked, [], 'nothing before a touch'); await page.evaluate(EAR);
  await page.evaluate(() => { const p = window.__exp.play.context.audio; window.__said = p.on; }); assert.equal(await page.evaluate(() => window.__said), false);
  await page.mouse.click(700, 300); await wait(page, 0.6); assert.deepEqual(asked, [], 'and nothing while Sound is off');
  const from = Date.now(); await page.click('[data-do="sound"]:visible'); await until(page, (m) => m.state.layers.base?.pieces > 0); note('start screen', { seconds: (Date.now() - from) / 1000 }); await until(page, (m) => Object.values(m.state.layers).every((one) => one.here)); await wait(page, 1.5); assert.deepEqual(asked, files, 'one after the other: the base first, the endings last');
  await music(page, (m) => ear(m)); await wait(page, 0.2); const quiet = await music(page, (m) => [m.state, m.memory, ear(m)]); assert.deepEqual(Object.entries(quiet[0].layers).filter(([, one]) => one.goal).map(([name]) => name), ['base'], 'only the base layer on the start screen'); note('start', { loud: quiet[2], ...quiet[1] });

  // a go: the count, and GO on the first beat
  const go = await music(page, async (m, p) => { p.start({ countdown: true }); while (p.phase !== 'running') await new Promise(requestAnimationFrame); return m.nodes.gate.context.currentTime - m.clock.zero / m.clock.rate; }); note('GO, seconds after the first beat', +go.toFixed(3)); assert.ok(Math.abs(go) < 0.09, `GO and the first beat: ${go} s`); await wait(page, 1.2);
  const run = await music(page, (m, p) => { const goal = m.state.layers; p.state.held = 4; return [goal, ear(m)]; }); assert.ok(run[0].base.goal === 1 && run[0].beat.goal === 1 && run[0].drive.goal < 0.2 && !run[0].cold.goal);
  await music(page, (m, p) => { p.manual(true); p.state.held = 4; p.state.height = 0.65; p.state.speed = 0; p.step(1 / 60); p.manual(false); }); await until(page, (m) => m.state.heat > 0.6 || m.state.layers.drive.goal > 0.6); note('heat from the rules', await music(page, (m) => [m.state.heat, m.state.layers.drive.goal]));
  // a word: down quickly, and back
  const dip = await music(page, async (m, p) => { const { duck } = m.nodes, { context } = duck, rows = []; p.context.audio.cue('good'); const t0 = context.currentTime; while (context.currentTime - t0 < 1.2) { rows.push([context.currentTime - t0, duck.gain.value]); await new Promise((r) => setTimeout(r, 4)); } const least = rows.reduce((a, b) => (b[1] < a[1] ? b : a)); return { least: +least[1].toFixed(3), at: +least[0].toFixed(3), half: +rows.find((r) => r[1] < 0.8)[0].toFixed(3), back: +rows.find((r) => r[0] > least[0] && r[1] > 0.95)[0].toFixed(3) }; }); note('a word', dip); assert.ok(dip.least < 0.65 && dip.half < 0.05 && dip.back < 1);

  // a pause: silence, and on in step
  await page.keyboard.press('p'); await page.phase('paused'); await wait(page, 0.9); const hush = await music(page, (m) => [m.nodes.level.gain.value, m.nodes.tone.frequency.value, ear(m), m.clock.zero]); note('pause', { level: +hush[0].toFixed(3), tone: Math.round(hush[1]), loud: hush[2] }); assert.ok(hush[0] < 0.002 && hush[1] < 520 && hush[2] < run[1] * 0.01);
  // the switch, in the pause list: a word and its state; pressed, the music goes, the sound stays; and it is remembered
  const row = '.pause .item[data-do="music"]'; assert.match(await page.textContent(row), /Music.*On/); await page.click(row); assert.match(await page.textContent(row), /Music.*Off/); await wait(page, 0.25); const off = await music(page, (m, p) => [ear(m), p.context.audio.on, localStorage.getItem('kw-arcade-music'), m.memory.live]); assert.deepEqual(off.slice(1, 3), [true, 'off']); assert.ok(off[0] < 1e-4, `silent: ${off[0]}`); await wait(page, 0.4); assert.equal((await music(page, (m) => m.memory)).live, 0, 'nothing stays decoded');
  assert.deepEqual((await page.settled(), await page.layout()), []); await page.click(row); await wait(page, 0.8); assert.ok(await music(page, (m) => m.state.layers.base.pieces) > 0, 'there again, for the moment the game goes on'); assert.equal(await page.evaluate(() => localStorage.getItem('kw-arcade-music')), null); assert.equal(await music(page, (m) => m.clock.zero), hush[3], 'the clock is the same');
  // Sound off while one plays: silent at once
  await page.keyboard.press('p'); await page.phase('running'); await page.evaluate(() => ear('all')); await wait(page, 0.6); const cut = await page.evaluate(async () => { const loud = ear('all'), p = window.__exp.play, m = p.context.music, { context } = m.nodes.gate, t0 = context.currentTime; p.context.act.sound(false); const rows = []; while (rows.length < 60) { rows.push([context.currentTime - t0, ear('all')]); await new Promise((r) => setTimeout(r, 5)); } return { on: p.context.audio.on, loud, silent: rows.find((r) => r[1] < 1e-5)?.[0] ?? null }; }); note('Sound off', cut); assert.equal(cut.on, false); assert.ok(cut.loud > 1e-3 && cut.silent !== null && cut.silent < 0.15); await wait(page, 0.5); assert.equal((await music(page, (m) => m.memory)).live, 0);
  await page.hooks((p) => { p.context.act.sound(true); }); await wait(page, 0.6); assert.ok(await music(page, (m) => m.state.layers.base.pieces) > 0);
  // a page nobody sees: the context stands still, and so does the music
  const hide = (v) => page.evaluate((v) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v), clockAt = () => music(page, (m) => [m.nodes.gate.context.state, m.nodes.gate.context.currentTime, m.memory.live]);
  await hide(true); await wait(page, 0.5); const a = await clockAt(); await wait(page, 0.6); const b = await clockAt(); assert.equal(a[0], 'suspended'); assert.deepEqual(a, b, 'not a sample further'); await hide(false); await wait(page, 0.3); note('hidden', { state: a[0], live: a[2], after: (await clockAt())[0] });
  // a result: its ending, then the base again
  await music(page, (m, p) => { p.resume({ countdown: false }); p.state.held = 4.99; p.state.height = 0.65; p.state.speed = 0; }); await page.phase('done'); await until(page, (m) => m.state.ending); const end = await music(page, async (m, p) => { const { context } = m.nodes.gate, t0 = context.currentTime, rows = []; while (context.currentTime - t0 < 6) { rows.push([context.currentTime - t0, m.nodes.level.gain.value, ear(m)]); await new Promise((r) => setTimeout(r, 50)); } return { ok: p.result?.ok, low: +Math.min(...rows.map((r) => r[1])).toFixed(4), back: +(rows.find((r) => r[0] > 1 && r[1] > 0.3)?.[0] ?? -1).toFixed(2), last: +rows.at(-1)[1].toFixed(3), quietest: Math.min(...rows.slice(2).map((r) => r[2])) }; }); note('ending', end); assert.ok(end.low < 0.05 && end.last > 0.4);
  note('most decoded, MB', +((await music(page, (m) => m.memory.most)) / 1e6).toFixed(2));

  // leaving: silent, shut, and nothing kept
  await music(page, (m) => { const { gate } = m.nodes; window.__left = { m, context: gate.context }; window.__weak = [new WeakRef(m), new WeakRef(gate)]; }); await page.evaluate(() => { window.__ears = window.__last = null; void window.__exp.play.close(); }); await page.waitForFunction(() => window.__left.context.state === 'closed'); const left = await page.evaluate(() => { const { memory } = window.__left.m; window.__left = null; return memory; }); note('left', left); assert.equal(left.live, 0); assert.equal(left.files, 0);
  const cdp = await page.context().newCDPSession(page); for (let i = 0; i < 4; i++) { await wait(page, 0.2); await cdp.send('HeapProfiler.collectGarbage'); } note('collected', await page.evaluate(() => window.__weak.map((one) => one.deref() === undefined))); assert.deepEqual(page.errors, []); await page.context().close();

  // switched off once: off in the next game, and nothing is fetched
  page = await opened('', (one) => one.addInitScript(() => localStorage.setItem('kw-arcade-music', 'off'))); await page.phase('start'); await page.click('[data-do="sound"]:visible'); await wait(page, 0.8); assert.deepEqual(asked, []); await page.playing(); await page.keyboard.press('p'); await page.phase('paused'); assert.match(await page.textContent(row), /Off/); await page.click(row); await until(page, (m) => m.state.layers.base?.pieces > 0); note('kept off, then on', asked.length); assert.deepEqual(page.errors, []); await page.context().close();
  // a visitor who saves data: no music, no request, no switch
  page = await opened('', (one) => one.addInitScript(() => Object.defineProperty(Navigator.prototype, 'connection', { configurable: true, get: () => ({ saveData: true }) }))); await page.phase('start'); await page.click('[data-do="sound"]:visible'); await page.playing(); await wait(page, 0.8); await page.keyboard.press('p'); await page.phase('paused'); assert.deepEqual(asked, []); assert.equal(await page.locator(row).count(), 0); note('saving data', 'no request, no switch'); assert.deepEqual(page.errors, []); await page.context().close();
  // offline, or no such file: silent and complete
  page = await opened('', null, true); await page.phase('start'); await page.click('[data-do="sound"]:visible'); await page.playing(false); await wait(page, 0.6); assert.equal(await page.hooks((p) => p.phase), 'running'); assert.ok(asked.length >= 1 && asked.length <= 3, `asked ${asked.length} times`); note('no file', { asked: asked.length, errors: page.errors.length }); assert.ok(page.errors.every((line) => /404/.test(line)), page.errors.join('\n')); await page.context().close();
}

(async () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'music-test-')), { tones, hum, SCORE } = await import('./music-tones.mjs'), { list, sounds } = tones(folder), left = (name) => Buffer.from(Float32Array.from({ length: sounds[name].length }, (_, i) => sounds[name].data[i * sounds[name].channels]).buffer); for (const name of Object.keys(sounds)) fs.writeFileSync(path.join(folder, `${name}.f32`), left(name));
  const lab = await bench();
  try {
    if (wants('seam')) { // ---- one loop, five rounds
      const page = await open(lab, folder); await page.evaluate(LAB);
      for (const rate of [48000, 44100]) {
        const one = await page.evaluate(async ({ rate }) => {
          const seconds = 104, { sound, clock, music, most } = await offline({ rate, seconds, todo: { 0: [['turn', 'start']], 0.5: [['turn', 'running']] } }), file = await whole('test-base.mp3', rate), a = sound.getChannelData(0), b = file.getChannelData(0), beat = await whole('test-beat.mp3', rate), c = beat.getChannelData(0);
          // what should be there: the loop as the whole file has it, at full level, from the third second on
          const from = 4 * rate, rows = []; let worst = 0, sum = 0, all = 0, worstAt = 0; const near = (at) => { let least = Infinity; for (const e of clock.edges) { const d = clock.place(at) - e; if (d >= 0 && d < clock.seam) least = Math.min(least, d); } return least < Infinity; }; let seam = 0;
          for (let i = from; i < 101 * rate; i++) { const p = clock.first + clock.place(i), want = b[p] + c[p] * Math.SQRT1_2 * Math.SQRT2, d = Math.abs(a[i] - want); sum += d * d; all += want * want; if (clock.place(i) < clock.seam) seam = Math.max(seam, d); else if (d > worst) { worst = d; worstAt = i / rate; } }
          // against the piece as it was before it was packed (48000 only): the seam may not be further from it than the rest is
          let seamOff = null, restOff = null, starts = null; if (rate === 48000) { const o = new Float32Array(await (await fetch('/music-test/base.f32')).arrayBuffer()), q = new Float32Array(await (await fetch('/music-test/beat.f32')).arrayBuffer()); starts = lagOf(b, o, clock.first); let s1 = 0, n1 = 0, s2 = 0, n2 = 0; const N = clock.loop; for (let i = from; i < 101 * rate; i++) { const p = clock.place(i), was = (p - starts + N) % N, d = (a[i] - o[was] - q[was]) ** 2; if (p < clock.seam) { s1 += d; n1++; } else { s2 += d; n2++; } } seamOff = +(10 * Math.log10(s1 / n1)).toFixed(1); restOff = +(10 * Math.log10(s2 / n2)).toFixed(1); }
          return { starts, seamOff, restOff, rounds: +((101 * rate - from) / clock.loop).toFixed(2), worst, worstAt, atTheSeam: seam, share: +(10 * Math.log10(sum / all)).toFixed(1), loud: Math.sqrt(all / (101 * rate - from)), pieces: clock.edges.length - 1, mostMB: +(music.memory.most / 1e6).toFixed(2), wholeMB: +(file.length * 2 * 4 / 1e6).toFixed(2) };
        }, { rate });
        found[`seam ${rate}`] = one; say(`seam ${rate}: ${JSON.stringify(one)}`);
        assert.ok(one.worst < 2e-4, 'every sample is the one of the file, in every round'); if (rate === 48000) { assert.equal(one.starts, 0, 'the first beat lies where the list says'); assert.ok(one.seamOff < one.restOff + 1.5, `the seam is as good as the rest: ${one.seamOff} and ${one.restOff} dB`); }
      }
      assert.deepEqual(page.errors, []); await page.context().close();
    }
    if (wants('step')) { // ---- layers that come late, go and come back, on and off, a new go
      const page = await open(lab, folder); await page.evaluate(LAB);
      for (const rate of [48000, 44100]) {
        const one = await page.evaluate(async ({ rate }) => {
          const names = ['base', 'beat', 'drive', 'cold', 'hot'], files = {}; for (const name of names) files[name] = (await whole(`test-${name}.mp3`, rate)).getChannelData(0);
          // how far each layer is from the clock at a moment, in samples, and how loud it is: its own noise, found in the sum
          const look = ({ sound, clock }, at, name, reach = Math.round(0.03 * rate)) => { const a = sound.getChannelData(0), n = Math.round(0.4 * rate), i0 = Math.round(at * rate), f = files[name]; let best = [0, 0]; for (let lag = -reach; lag <= reach; lag++) { let dot = 0, e = 0; for (let i = 0; i < n; i += 5) { const p = clock.first + clock.place(i0 + i) + lag, y = f[p] ?? 0; dot += a[i0 + i] * y; e += y * y; } const g = dot / e; if (Math.abs(g) > Math.abs(best[0])) best = [g, lag]; } return [best[1], +best[0].toFixed(2)]; };
          const all = (run, at, reach) => Object.fromEntries(names.map((name) => [name, look(run, at, name, reach)]));
          // a game: the start screen, a count from 2.0 to 4.1, heat that comes and goes, a pause, sound off and on, music off and on; looked at in the fifth and sixth round
          const first = await offline({ rate, seconds: 128, set: 'test', first: 'cold', todo: { 0: [['turn', 'start']], 2: [['top', 2.1], ['turn', 'countdown']], 4: [['turn', 'running']], 37.25: [['heat', 1]], 50: [['heat', 0]], 58: [['turn', 'paused']], 61.5: [['turn', 'countdown']], 63.5: [['turn', 'running']], 66.75: [['sound', false]], 71.25: [['sound', true]], 80.5: [['set', false]], 84.25: [['set', true]], 90.75: [['heat', 0.7]], 95: [['mood', 'hot']], 110.25: [['mood', 'cold']] } });
          const go = (first.clock.zero / rate).toFixed(4);
          const at = Object.fromEntries([1.5, 3.2, 6, 45, 57, 60.5, 69, 79, 83, 94, 100, 106, 118, 126].map((t) => [t, all(first, t)]));
          // the crossing of two moods: never much quieter than either
          const level = (t, wide = 0.2) => { const a = first.sound.getChannelData(0); let e = 0; const i0 = Math.round(t * rate), n = Math.round(wide * rate); for (let i = 0; i < n; i++) e += a[i0 + i] ** 2; return 10 * Math.log10(e / n); }; const before = level(93, 1.5), after = level(100, 1.5); let least = Infinity; for (let t = 95; t < 99; t += 0.1) least = Math.min(least, level(t));
          return { go, at, crossing: { before: +before.toFixed(1), after: +after.toFixed(1), least: +least.toFixed(1) }, mostMB: +(first.music.memory.most / 1e6).toFixed(2) };
        }, { rate });
        found[`step ${rate}`] = one; say(`step ${rate}: GO at ${one.go}, most ${one.mostMB} MB, crossing ${JSON.stringify(one.crossing)}`); const near = (t, name, least, most = 1.12) => { const [lag, gain] = one.at[t][name]; assert.ok(Math.abs(lag) <= rate / 1000 && gain > least && gain < most, `${name} at ${t} s: ${gain}, ${lag} samples off`); }, gone = (t, names) => { for (const name of names) assert.ok(Math.abs(one.at[t][name][1]) < 0.18, `${name} at ${t} s is still there`); };
        for (const [t, layers] of Object.entries(one.at)) say(`   ${t.padStart(5)} s  ${Object.entries(layers).map(([name, [lag, gain]]) => `${name} ${Math.abs(gain) < 0.04 ? '-' : `${gain} (${lag})`}`).join('   ')}`);
        for (const t of [6, 57, 79, 94, 118, 126]) for (const name of ['base', 'beat', 'cold']) near(t, name, 0.9); for (const t of [100, 106]) for (const name of ['base', 'beat', 'hot']) near(t, name, 0.9); near(45, 'drive', 0.9); for (const t of [94, 106, 126]) near(t, 'drive', 0.8); gone(60.5, ['base', 'beat', 'drive', 'cold', 'hot']);
        for (const t of [6, 57, 79]) gone(t, ['drive', 'hot']); for (const t of [69, 83]) gone(t, ['base', 'beat', 'drive', 'cold', 'hot']); for (const t of [100, 106]) gone(t, ['cold']); assert.ok(Math.abs(one.go - 4.1) < 0.003, 'the loop begins with GO'); assert.ok(one.crossing.least > Math.min(one.crossing.before, one.crossing.after) - 1.5, 'no hole between two moods');
      }
      assert.deepEqual(page.errors, []); await page.context().close();
    }
    if (wants('soft')) { // ---- a click is a corner in the wave: on a low tone the second difference is almost nothing, and a cut makes it a thousand times that
      tones(folder, { score: { ...SCORE, set: 'hum' }, make: (k, seconds) => hum([60, 80, 100, 120, 120, 90, 70][k], seconds, 0.15) }); const page = await open(lab, folder); await page.evaluate(LAB);
      const one = await page.evaluate(async () => {
        const rate = 48000, todo = { 0: [['turn', 'start']], 3: [['top', 2.1], ['turn', 'countdown']], 4: [['top', 1.02]], 5: [['turn', 'running']], 7: [['heat', 1]], 9: [['duck']], 9.25: [['duck']], 11: [['turn', 'paused']], 13: [['turn', 'running']], 15: [['mood', 'hot']], 18: [['mood', 'cold']], 18.5: [['mood', 'hot']], 21: [['stop', 0.5]], 23: [['play']], 25: [['set', false]], 27: [['set', true]], 29: [['heat', 0]], 31: [['sound', false]], 33: [['sound', true]], 35: [['prepare', true]], 36: [['turn', 'done'], ['end', true]], 42: [['turn', 'start']], 44: [['turn', 'running']], 46: [['prepare', false]], 47: [['turn', 'done'], ['end', false]], 48: [['turn', 'running']], 50: [['leave']] };
        const { sound } = await offline({ rate, seconds: 52, set: 'hum', first: 'cold', tap: 'gate', todo }), a = sound.getChannelData(0), corner = (from, to) => { let most = 0; for (let i = Math.max(1, Math.round(from * rate)); i < Math.min(a.length - 1, to * rate); i++) most = Math.max(most, Math.abs(a[i - 1] - 2 * a[i] + a[i + 1])); return most; };
        const rows = Object.entries(todo).map(([t, what]) => [+t, what.map((w) => w.join(' ')).join(', '), corner(+t, +t + 1)]).sort((x, y) => y[2] - x[2]); let peak = 0; for (const x of a) peak = Math.max(peak, Math.abs(x)); return { peak, all: corner(0, 52), worst: rows.slice(0, 4), calm: corner(19.9, 21) };
      }); found.soft = one; say(`soft: ${JSON.stringify(one)}`); assert.ok(one.all < 0.006 * one.peak, 'no corner in the wave'); assert.deepEqual(page.errors, []); await page.context().close();
    }
    if (wants('switch')) { const { MUSIC } = await import('../../play/20270119/names.js'), bad = [];
      for (const key of Object.keys(MUSIC)) for (const [width, height] of [[390, 844], [844, 390]]) { const page = await lab.open(`play=${key}&project=none&room=0&seed=7`, { width, height, touch: true }); await page.phase('start'); await page.evaluate(() => { const p = window.__exp.play; p.start({ countdown: false }); }); await page.phase('running'); await page.waitForTimeout(400); await page.hooks((p) => p.pause()); await page.phase('paused'); await page.waitForTimeout(900);
        const over = await page.layout(), row = page.locator('.play-hud [data-do="music"]:visible'), on = () => page.evaluate(() => window.__exp.play.context.music.on), words = []; if (await row.count() === 1) for (let i = 0; i < 2; i++) { await row.tap(); await page.waitForTimeout(200); words.push(`${(await row.textContent()).replace(/^\s*Music\s*/, '').trim()} ${await on()}`); } if (words.join() !== 'Off false,On true' || page.errors.length || over.length) bad.push(`${key} ${width}x${height}: ${words.join() || 'no switch'} ${page.errors} ${over}`); await page.context().close(); }
      say(`switch: ${Object.keys(MUSIC).length} games`); assert.deepEqual(bad, []); }
    if (wants('frame')) await frame(lab, folder, list);
  } finally { await lab.close(); fs.rmSync(folder, { recursive: true, force: true }); if (out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'music.json'), JSON.stringify(found, null, 1)); } }
})().catch((error) => { console.error(error); process.exitCode = 1; });
