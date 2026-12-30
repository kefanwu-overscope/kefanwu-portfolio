// A film of STRETCH GOAL, 60 pictures a second, with its sound. Time is stepped by hand; the hand that plays is real input: a mouse that circles the crank with Space
// to bank (one sample with the arrow key), or two thumbs on the glass. One game lasts longer than the film: it is ONE game without a break in the play, of which the
// sample named in SKIP is left out, joined by a dissolve of a quarter of a second. Every sound that was asked for is played once more through the same code into an offline context.
//   node stretch-film.cjs <desk|phone> <out.mp4> [folder for single pictures]     (PLAYWRIGHT_MODULE, FFMPEG; DRY=1: only the play, what happens when)
const { bench, AT } = require('../play-tests/browser.cjs'), { spawn, spawnSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
const [size, out, stills] = process.argv.slice(2), PHONE = size === 'phone', FFMPEG = process.env.FFMPEG || 'ffmpeg', FPS = 60, DRY = process.env.DRY === '1', FADE = 15, SKIP = 3, BEFORE = 1.3, AFTER = 3.4; // SKIP: the round left out; s before Start and after the end
(async () => {
  const { PLAN } = await import('./stretch-film-player.js'), lab = await bench(), W = PHONE ? 390 : 1440, H = PHONE ? 844 : 900, folder = path.dirname(path.resolve(out)), name = path.basename(out, '.mp4'), segment = (i) => path.join(folder, `${name}-part${i}.mp4`);
  try {
    const page = await lab.open(`play=materialTest&seed=${PLAN.seed}&project=none&room=0&sound=1`, { width: W, height: H, touch: PHONE, scale: PHONE ? 2 : 1 });
    await page.phase('start'); await page.settled(); if (await page.locator(AT.sound).getAttribute('aria-pressed') !== 'true') await page.locator(AT.sound).click(); await page.settled(); const cdp = await page.context().newCDPSession(page);
    await page.evaluate(async (phone) => { const { makeFilm } = await import('/tools/studio-play-20270119/stretch-film-player.js'), p = window.__exp.play; p.manual(true); window.__film = makeFilm(p, { phone }); }, PHONE);
    if (stills) fs.mkdirSync(stills, { recursive: true });
    let part = 0, ffmpeg = null, done = null, inPart = 0, before = 0, now = null, recording = true, hand = PHONE ? [[W / 2, H * 0.9, 0], [0, 0, 0]] : [[W * 0.62, H * 0.55, 0]]; const lengths = [], cues = [], voices = [], told = [];
    const open = () => { inPart = 0; if (DRY) return; ffmpeg = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', `${FPS}`, '-i', '-', '-c:v', 'libx264', '-crf', '12', '-preset', 'veryfast', '-vf', 'scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-r', `${FPS}`, segment(part)], { stdio: ['pipe', 'inherit', 'inherit'] }); done = new Promise((go, no) => ffmpeg.on('close', (code) => (code ? no(new Error(`ffmpeg ${code}`)) : go()))); };
    const shut = async () => { lengths.push(inPart); before += (inPart - FADE) / FPS; if (!DRY) { ffmpeg.stdin.end(); await done; } part++; };
    open(); let tail = 0;
    const frame = async () => {
      now = await page.evaluate((at) => window.__film.next(at), hand); if (now.event) told.push(`${(before + inPart / FPS).toFixed(1)}${recording ? '' : ' (left out)'} ${now.event}`);
      const swapped = now.stage === 'swap', cut = now.round === SKIP - 1 && swapped && now.since > 0.5 || now.round === SKIP && !(swapped && now.since > 0.1);
      if (!recording && !cut) { recording = true; open(); } if (recording && cut && ++tail > FADE) { await shut(); recording = false; } if (!recording) return;
      const at = before + inPart / FPS; for (const [word, options] of now.cues) cues.push([at, word, options]); voices.push([at, now.voice]);
      if (!DRY) { const shot = await page.screenshot({ type: 'jpeg', quality: 96 }); if (!ffmpeg.stdin.write(shot)) await new Promise((go) => ffmpeg.stdin.once('drain', go)); const f = Math.round(at * FPS); if (stills && f % FPS === 0) fs.writeFileSync(path.join(stills, `${size}-${String(f / FPS).padStart(2, '0')}.jpg`), shot); }
      inPart++;
    };
    const wait = async (seconds) => { for (let i = 0; i < Math.round(seconds * FPS); i++) await frame(); }, touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
    const go = async (x1, y1, seconds) => { const [x0, y0] = hand[0], n = Math.round(seconds * FPS); for (let i = 1; i <= n; i++) { const t = i / n, s = t * t * t * (10 - 15 * t + 6 * t * t); hand[0] = [x0 + (x1 - x0) * s, y0 + (y1 - y0) * s, 0]; await page.mouse.move(hand[0][0], hand[0][1]); await frame(); } };
    const middle = async (selector, dx = 0, dy = 0) => { const b = await page.locator(selector).first().boundingBox(); return [b.x + b.width / 2 + dx, b.y + b.height / 2 + dy, b.width / 2]; };
    // the start screen
    await wait(BEFORE); const red = await middle('.play-hud .begin', 12, 16); if (PHONE) { hand[0] = [red[0], red[1], 1]; await touch('touchStart', [{ x: red[0], y: red[1], id: 0 }]); await wait(0.12); await touch('touchEnd', []); hand[0][2] = 0; } else { await go(red[0], red[1], 0.6); await page.mouse.down(); await wait(0.1); await page.mouse.up(); }
    // the game: the right hand is on the crank, the left one banks
    let spot = null, down = false, key = false, banks = 0, end = 0, was = '', reach = 0;
    while (end < AFTER * FPS) {
      await frame(); if (now.phase === 'done') { end++; if (!PHONE && hand[0][0] < W + 30) hand[0] = [hand[0][0] + 14, hand[0][1] + 6, 0]; } if (now.phase !== 'running') { if (now.phase === 'done' && PHONE) hand.forEach((one) => { one[2] = 0; }); continue; }
      if (!spot) { await page.settled(); const c = await middle('.stretch-crank'), b = await middle('.rh .hands .left .act', PHONE ? -4 : 22, 10); spot = { x: c[0], y: c[1], r: 0.84 * c[2], bank: b }; }
      const { want } = now, on = want.turn !== undefined || want.hold; let to = null;
      if (want.turn !== undefined || want.soon === 'knob') { const a = want.turn ?? want.angle; to = [spot.x + spot.r * Math.cos(a), spot.y + spot.r * Math.sin(a)]; } else if (want.hold || want.soon) to = [spot.x + 4, spot.y + 6]; const kind = want.turn !== undefined || want.soon === 'knob' ? 'knob' : to ? 'hub' : ''; if (kind && kind !== was) { was = kind; reach = 0; } reach = Math.min(1, reach + 1 / 14);
      if (want.bank && !banks) banks = 16; else if (banks > 0) banks--; // (a press of a quarter of a second)
      if (PHONE) {
        const press = banks > 4, had = hand.map((one) => one[2]); if (to) hand[0] = [...to, on ? 1 : 0]; else hand[0][2] = want.bank && had[0] ? 1 : 0; hand[1] = [spot.bank[0], spot.bank[1], press ? 1 : 0];
        const points = [0, 1].filter((k) => hand[k][2]).map((k) => ({ x: hand[k][0], y: hand[k][1], id: k })), gone = [0, 1].some((k) => had[k] && !hand[k][2]), came = [0, 1].some((k) => !had[k] && hand[k][2]);
        if (gone) await touch('touchEnd', []); if (points.length) { if (came || gone) await touch('touchStart', points); else if (hand[0][2]) await touch('touchMove', points); } // (an end takes every finger away: the other thumb is put back before the next picture)
      } else {
        if (banks === 16) await page.keyboard.down('Space'); if (banks === 4) await page.keyboard.up('Space');
        if (to) { const [x, y] = hand[0]; hand[0] = [x + (to[0] - x) * reach, y + (to[1] - y) * reach, on ? 1 : 0]; await page.mouse.move(hand[0][0], hand[0][1]); } const press = !!want.hold; if (press !== key) { key = press; await page.keyboard[key ? 'down' : 'up']('ArrowRight'); }
        const hold = want.turn !== undefined; if (hold !== down) { down = hold; await page.mouse[down ? 'down' : 'up'](); }
      }
    }
    await shut(); const seconds = lengths.reduce((a, b) => a + b, 0) / FPS - (lengths.length - 1) * FADE / FPS;
    console.log(told.join('\n')); console.log(JSON.stringify({ seconds, parts: lengths.map((n) => +(n / FPS).toFixed(2)), result: await page.evaluate(() => window.__exp.play.result), errors: page.errors, words: cues.filter(([, w]) => w !== 'ratchet').map(([t, w]) => `${t.toFixed(1)} ${w}`).join(' ') })); await page.close(); if (DRY) return;

    // the sound
    const studio = await lab.open('room=0&project=none', { width: 400, height: 300 }), pcm = await studio.evaluate(async ([cues, voices, seconds]) => {
      const { createAudio } = await import('/play/20270119/audio.js'), { makeSounds } = await import('/play/20270119/stretch-sound.js'), rate = 48000, context = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate), audio = createAudio({ context, on: true }), voice = makeSounds(audio);
      for (const [t, word, options] of cues) audio.cue(word, { ...options, delay: t + (options.delay || 0) }); let was = '', last = 0;
      for (const [t, v] of voices) { const id = Object.values(v).map((x) => (+x).toFixed(2)).join(), at = Math.max(1, Math.round(t * rate / 128)); if (id === was || at <= last) continue; was = id; last = at; context.suspend(at * 128 / rate).then(() => { voice.set(v); context.resume(); }).catch(() => {}); }
      const b = await context.startRendering(), l = b.getChannelData(0), r = b.getChannelData(1), both = new Int16Array(2 * l.length); let peak = 0; for (let i = 0; i < l.length; i++) { peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i])); both[2 * i] = 32767 * Math.max(-1, Math.min(1, l[i])); both[2 * i + 1] = 32767 * Math.max(-1, Math.min(1, r[i])); }
      const bytes = new Uint8Array(both.buffer); let text = ''; for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768)); return { peak, data: btoa(text) };
    }, [cues, voices, seconds]); const raw = path.join(folder, `${name}.pcm`); fs.writeFileSync(raw, Buffer.from(pcm.data, 'base64'));
    let chain = '', label = '[0:v]', at = 0; for (let i = 1; i < part; i++) { at += (lengths[i - 1] - FADE) / FPS; chain += `${label}[${i}:v]xfade=transition=fade:duration=${FADE / FPS}:offset=${at.toFixed(4)}[v${i}];`; label = `[v${i}]`; } chain += `${label}format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709[v]`;
    const joined = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', ...lengths.flatMap((n, i) => ['-i', segment(i)]), '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', raw, '-filter_complex', chain, '-map', '[v]', '-map', `${part}:a`, '-c:v', 'libx264', '-profile:v', 'high', '-crf', process.env.CRF || '20', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-r', `${FPS}`, '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' }); if (joined.status) throw new Error('not joined');
    fs.rmSync(raw); lengths.forEach((n, i) => fs.rmSync(segment(i))); console.log(JSON.stringify({ film: out, 'loudest sample': +pcm.peak.toFixed(3), bytes: fs.statSync(out).size, errors: studio.errors }));
  } finally { await lab.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
