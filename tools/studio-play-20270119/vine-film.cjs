// A film of GROWTH SPURT, 60 pictures a second, with its sound. Time is stepped by hand (the play's by the frame's hooks, what CSS moves by setting each
// animation's time); the hand that plays is real input: two keys, or two thumbs on the glass. One round lasts about 53 s, too long for a film of 35: it is
// ONE real round without a break in the play, of which the stretches named in PARTS are shown, joined by a dissolve of a quarter of a second. Every sound that was
// asked for is written down with the film's time and played once more through the same code into an offline context.
//   node vine-film.cjs <desk|phone> <out.mp4> [folder for single pictures]     (PLAYWRIGHT_MODULE, FFMPEG; DRY=1: only the play, what happens when)
const { bench, AT } = require('../play-tests/browser.cjs'), { spawn, spawnSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
const [size, out, stills] = process.argv.slice(2), PHONE = size === 'phone', FFMPEG = process.env.FFMPEG || 'ffmpeg', FPS = 60, DRY = process.env.DRY === '1', FADE = 15;
const SEED = 7, PARTS = [[-99, 9.0], [17.9, 20.3], [26.8, 30.6], [43.0, 999]], GREEDY = [5, 12], AFTER = 4.4; // seconds of the round; where the hand fills it too much
const POINTER = '<svg width="26" height="34" viewBox="0 0 26 34" style="display:block"><path d="M2 2v24l6.2-5.6 4.4 10 4.4-1.9-4.4-9.8H21z" fill="#fff" stroke="#111" stroke-width="1.8" stroke-linejoin="round"/></svg>';
const swap = (code, a, b) => { if (!code.includes(a)) throw new Error(`not found: ${a}`); return code.replace(a, b); };
const TELL = (code) => swap(code, 'cue: (name, options) => say(kit, name, options)', 'cue: (name, options) => { (globalThis.__cues ||= []).push([name, { ...options }]); return say(kit, name, options); }');
const HEAR = (code) => swap(code, 'return { set(values) {', 'return { set(values) { globalThis.__voices = values;');
const written = async (route, change) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: change(await answer.text()) }); };
(async () => {
  const lab = await bench(), W = PHONE ? 390 : 1440, H = PHONE ? 844 : 900, folder = path.dirname(path.resolve(out)), name = path.basename(out, '.mp4'), segment = (i) => path.join(folder, `${name}-part${i}.mp4`);
  try {
    const page = await lab.open(`play=vineRobot&room=0&project=none&seed=${SEED}&sound=1`, { width: W, height: H, touch: PHONE, scale: PHONE ? 2 : 1 }, async (p) => { await p.route(/\/audio\.js(\?.*)?$/, (r) => written(r, TELL)); await p.route(/\/vine-sound\.js(\?.*)?$/, (r) => written(r, HEAR)); });
    await page.phase('start'); await page.settled(); if (await page.locator(AT.sound).getAttribute('aria-pressed') !== 'true') await page.locator(AT.sound).click(); await page.settled(); const cdp = await page.context().newCDPSession(page);
    await page.evaluate(async ([pointer, phone, greedy]) => {
      const { bot } = await import('/play/20270119/vine-core.js'), play = window.__exp.play, good = bot(1); play.manual(true); play.best?.(null); window.__cues = [];
      const make = () => { const hand = document.createElement('div'); hand.style.cssText = `position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;will-change:transform;${phone ? 'width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:rgba(255,255,255,.28);border:2px solid rgba(255,255,255,.75);box-shadow:0 0 0 1px rgba(0,0,0,.35);opacity:0;box-sizing:border-box' : 'filter:drop-shadow(0 2px 3px rgba(0,0,0,.45))'}`; if (!phone) hand.innerHTML = pointer; document.body.append(hand); return hand; }, hands = phone ? [make(), make()] : [make()], own = new WeakMap(); for (const one of document.getAnimations()) { const end = one.effect.getComputedTiming().endTime; if (Number.isFinite(end)) { one.finish(); own.set(one, { from: -1e6, at: 0 }); } } // (what had come in before the film has come in)
      window.__film = { now: 0, cues: 0,
        next(dt, fingers) {
          play.step(dt); this.now += dt; hands.forEach((hand, i) => { const [x, y, down] = fingers[i] || [0, 0, 0]; if (fingers[i]) hand.style.transform = `translate(${x}px, ${y}px)${phone && down ? ' scale(.9)' : ''}`; if (phone) hand.style.opacity = down ? 1 : Math.max(0, Number(hand.style.opacity) - 0.12); else hand.style.opacity = y > innerHeight - 2 ? 0 : 1; });
          for (const a of document.getAnimations()) { let t = own.get(a); if (!t) { t = { from: this.now, at: Math.min(16, a.currentTime || 0) }; own.set(a, t); a.pause(); } const at = t.at + 1000 * (this.now - t.from), end = a.effect.getComputedTiming().endTime; if (at >= end) a.finish(); else a.currentTime = at; }
          const cues = window.__cues.slice(this.cues); this.cues = window.__cues.length; const s = play.state, running = play.phase === 'running'; let want = null; if (running && !s.done) { want = good(s) || {}; if (s.phase === 'in' && s.tip > greedy[0] && s.tip < greedy[1] && !s.bursts) want = { grow: true }; }
          return { cues, voices: window.__voices, want: want && [!!want.grow, !!want.reel], time: s.time, tip: s.tip, phase: play.phase, done: !!s.done, note: document.querySelector('.play-hud .tell:not([hidden])')?.textContent || '' };
        } };
    }, [POINTER, PHONE, GREEDY]);
    if (stills) fs.mkdirSync(stills, { recursive: true });
    let part = 0, ffmpeg = null, done = null, frames = 0, inPart = 0, before = 0, tail = 0, now = null, hand = [[W * 0.62, H * 0.55, 0], PHONE ? [0, 0, 0] : null].filter(Boolean); const lengths = [], cues = [], voices = [], told = []; let lastNote = '';
    const open = () => { inPart = 0; tail = 0; if (DRY) return; ffmpeg = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', `${FPS}`, '-i', '-', '-c:v', 'libx264', '-crf', '12', '-preset', 'veryfast', '-vf', 'scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-r', `${FPS}`, segment(part)], { stdio: ['pipe', 'inherit', 'inherit'] }); done = new Promise((go, no) => ffmpeg.on('close', (code) => (code ? no(new Error(`ffmpeg ${code}`)) : go()))); };
    const shut = async () => { lengths.push(inPart); before += (inPart - FADE) / FPS; if (!DRY) { ffmpeg.stdin.end(); await done; } part++; };
    open(); let recording = true;
    const frame = async () => {
      now = await page.evaluate(([dt, h]) => window.__film.next(dt, h), [1 / FPS, hand]); const [from, to] = PARTS[Math.min(part, PARTS.length - 1)], t = now.phase === 'running' || now.done ? now.time : -1;
      if (!recording && t >= from) { recording = true; open(); } if (now.note !== lastNote) { lastNote = now.note; if (lastNote) told.push(`${t.toFixed(1)} s of the round, ${recording ? (before + inPart / FPS).toFixed(1) : 'not in the film'}: ${lastNote}`); }
      if (!recording) return; const at = before + inPart / FPS; for (const [word, options] of now.cues) cues.push([at, word, options]); voices.push([at, now.voices]);
      if (!DRY) { const shot = await page.screenshot({ type: 'jpeg', quality: 96 }); if (!ffmpeg.stdin.write(shot)) await new Promise((go) => ffmpeg.stdin.once('drain', go)); const f = Math.round(at * FPS); if (stills && f % FPS === 0) fs.writeFileSync(path.join(stills, `${size}-${String(f / FPS).padStart(2, '0')}.jpg`), shot); }
      inPart++; frames++; if (t >= to && ++tail >= FADE) { await shut(); recording = false; }
    };
    const wait = async (seconds) => { for (let i = 0; i < Math.round(seconds * FPS); i++) await frame(); }, touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
    const go = async (x1, y1, seconds) => { const [x0, y0] = hand[0], n = Math.round(seconds * FPS); for (let i = 1; i <= n; i++) { const t = i / n, s = t * t * t * (10 - 15 * t + 6 * t * t); hand[0] = [x0 + (x1 - x0) * s, y0 + (y1 - y0) * s, 0]; if (!PHONE) await page.mouse.move(hand[0][0], hand[0][1]); await frame(); } };
    const middle = async (selector, words, dx = 0, dy = 0) => { let one = page.locator(selector); if (words) one = one.filter({ hasText: words }); const b = await one.first().boundingBox(); return [b.x + b.width / 2 + dx, b.y + b.height / 2 + dy]; };
    // the start screen
    await wait(1.6); const red = await middle('.play-hud .begin', null, 8, 10); if (PHONE) { hand[0] = [...red, 1]; await touch('touchStart', [{ x: red[0], y: red[1], id: 0 }]); await wait(0.12); await touch('touchEnd', []); hand[0][2] = 0; } else { await go(...red, 0.7); await page.mouse.down(); await wait(0.1); await page.mouse.up(); }
    // the round: what is wanted goes to the keys or the thumbs; a thumb needs a moment between two touches
    const held = [false, false], KEYS = ['Space', 'ArrowDown']; let spots = null, rest = [0, 0], quiet = 0, end = 0;
    while (end < AFTER * FPS) {
      await frame(); if (now.phase === 'done' || now.done) end++; if (!PHONE && !spots && now.phase === 'running') { spots = []; await go(W * 0.985, H * 0.47, 0.5); } if (!PHONE && spots && ++quiet > 40) hand[0] = [W, H, 0]; if (PHONE && !spots && now.phase === 'running') { await page.settled(); spots = [await middle('.play-hud .act[aria-label="Grow"]', null, 6, 8), await middle('.play-hud .act[aria-label="Reel"]', null, -5, 7)]; }
      const want = now.want || [false, false]; for (const i of [0, 1]) { rest[i]--; if (want[i] === held[i] || rest[i] > 0) continue; held[i] = want[i]; rest[i] = 4; if (!PHONE) await page.keyboard[held[i] ? 'down' : 'up'](KEYS[i]); else { hand[i] = [...spots[i], held[i] ? 1 : 0]; const points = [0, 1].filter((k) => held[k]).map((k) => ({ x: spots[k][0], y: spots[k][1], id: k + 1 })); if (!held[i]) await touch('touchEnd', []); if (points.length) await touch('touchStart', points); } } // (an end takes every finger away: the other thumb is put back before the next picture)
    }
    await shut(); const seconds = lengths.reduce((a, b) => a + b, 0) / FPS - (lengths.length - 1) * FADE / FPS;
    console.log(told.join('\n')); console.log(JSON.stringify({ seconds, parts: lengths.map((n) => +(n / FPS).toFixed(2)), result: await page.evaluate(() => window.__exp.play.result), errors: page.errors, words: cues.map(([t, w]) => `${t.toFixed(1)} ${w}`).join(' ') })); await page.close(); if (DRY) return;

    // the sound
    const studio = await lab.open('room=0&project=none', { width: 400, height: 300 }), pcm = await studio.evaluate(async ([cues, voices, seconds]) => {
      const { createAudio } = await import('/play/20270119/audio.js'), { createSound } = await import('/play/20270119/vine-sound.js'), rate = 48000, context = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate), audio = createAudio({ context, on: true }), sound = createSound(audio);
      for (const [t, word, options] of cues) audio.cue(word, { ...options, delay: t + (options.delay || 0) }); let was = '', last = -1;
      for (const [t, v] of voices) { if (!v) continue; const now = JSON.stringify(v, (k, x) => (typeof x === 'number' ? +x.toFixed(2) : x)), at = Math.max(1, Math.round(t * rate / 128)); if (now === was || at <= last) continue; was = now; last = at; context.suspend(at * 128 / rate).then(() => { sound.set(v); context.resume(); }).catch(() => {}); }
      const b = await context.startRendering(), l = b.getChannelData(0), r = b.getChannelData(1), both = new Int16Array(2 * l.length); let peak = 0; for (let i = 0; i < l.length; i++) { peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i])); both[2 * i] = 32767 * Math.max(-1, Math.min(1, l[i])); both[2 * i + 1] = 32767 * Math.max(-1, Math.min(1, r[i])); }
      const bytes = new Uint8Array(both.buffer); let text = ''; for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768)); return { peak, data: btoa(text) };
    }, [cues, voices, seconds]); const raw = path.join(folder, `${name}.pcm`); fs.writeFileSync(raw, Buffer.from(pcm.data, 'base64'));
    let chain = '', label = '[0:v]', at = 0; for (let i = 1; i < part; i++) { at += (lengths[i - 1] - FADE) / FPS; chain += `${label}[${i}:v]xfade=transition=fade:duration=${FADE / FPS}:offset=${at.toFixed(4)}[v${i}];`; label = `[v${i}]`; } chain += `${label}format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709[v]`;
    const joined = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', ...lengths.flatMap((n, i) => ['-i', segment(i)]), '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', raw, '-filter_complex', chain, '-map', '[v]', '-map', `${part}:a`, '-c:v', 'libx264', '-profile:v', 'high', '-crf', process.env.CRF || '20', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-r', `${FPS}`, '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' }); if (joined.status) throw new Error('not joined');
    fs.rmSync(raw); lengths.forEach((n, i) => fs.rmSync(segment(i))); console.log(JSON.stringify({ film: out, 'loudest sample': +pcm.peak.toFixed(3), bytes: fs.statSync(out).size, errors: studio.errors }));
  } finally { await lab.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
