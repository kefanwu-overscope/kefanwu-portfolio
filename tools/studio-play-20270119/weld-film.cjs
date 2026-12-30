// A film of TIG Master. Time is stepped by hand; the hands are real: a mouse with its buttons and wheel, or three fingers on the glass, sent by Chrome. The sound is the
// play's own, worked out afterwards from what was heard.
//   node tools/studio-play-20270119/weld-film.cjs desk|phone <out.mp4> [dry = no pictures, only what happens | small = every fourth picture]       FFMPEG = ffmpeg's path; TMP and TEMP on E:
// What is played: the start screen, the count, a pool, the first dabs, joined; then the current is left too high and is caught in time (the narrow escape); later the rod stays in
// too long and the row breaks (the mistake); on to the end, and the bead turned in clean light.
const { bench, AT } = require('../play-tests/browser.cjs'), { spawn, spawnSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
const [,, size = 'desk', out = 'weld.mp4', how = ''] = process.argv, phone = size === 'phone', FF = process.env.FFMPEG || 'ffmpeg', FPS = 60, DRY = how === 'dry', EVERY = how === 'small' ? 4 : 1;
const START = 2.0, END = 5.6, ESCAPE = [27, 34], SLIP = 50, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (u) => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); };
(async () => {
  const lab = await bench(), page = await lab.open('play=weld&seed=11&project=none&room=0', phone ? { width: 390, height: 844, touch: true, scale: 2 } : { width: 1440, height: 900 }), cdp = await page.context().newCDPSession(page);
  try {
    await page.phase(['start', 'failed']); await page.settled(); if (await page.evaluate(() => document.querySelector('.play-hud').dataset.sound) !== 'on') await page.locator(AT.sound).first().click(); await page.settled(); if (!phone) await page.mouse.move(900, 420);
    await page.evaluate(async (phone) => { const { makeFilm } = await import('/tools/studio-play-20270119/weld-film-page.js'), p = window.__exp.play; p.manual(true); window.__film = makeFilm(p, { phone }); }, phone);
    const silent = out.replace(/\.mp4$/, '-silent.mp4'), wav = out.replace(/\.mp4$/, '.wav'); fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    const ff = DRY ? null : spawn(FF, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS / EVERY), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-profile:v', 'high', '-crf', process.env.CRF || '20', '-preset', 'medium', '-vf', 'scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', silent], { stdio: ['pipe', 'inherit', 'inherit'] }), ended = ff && new Promise((go) => ff.on('close', go));
    const box = (selector) => page.locator(selector).first().evaluate((el) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width, r.height]; }), hand = () => page.evaluate(() => { const h = window.__exp.play.context.stage.scene.userData.hand; return [h.x, h.gear || 0.14]; });

    /* ---------- the hands ---------- */
    const mouse = { x: 900, y: 420, seen: true }, fingers = new Map(), touch = async (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points }), put = async (id, x, y) => { fingers.set(id, { id, x, y }); await touch('touchStart', [...fingers.values()]); }, drag = async (id, x, y) => { fingers.set(id, { id, x, y }); await touch('touchMove', [...fingers.values()]); }, lift = async (id) => { const one = fingers.get(id); if (!one) return; fingers.delete(id); await touch('touchEnd', [one]); }, ghosts = {};
    const go = async (x, y) => { mouse.x = x; mouse.y = y; await page.mouse.move(x, y); }, shown = () => (phone ? [1, 2, 3].map((id) => { const f = fingers.get(id); if (f) ghosts[id] = [f.x, f.y]; return ghosts[id] ? [...ghosts[id], !!f] : null; }) : [[mouse.x, mouse.y, mouse.seen]]);
    let s = { phase: 'start', t: 0, x: 0, width: 0, current: 0.6 }, n = 0, after = 0, places = null, from = [900, 420];
    // the player's head: where the torch should be, whether the rod goes in, how much current is wanted
    const me = { x: 2, pace: 0, dab: 0, rod: false, until: 0, want: 0.6, looked: 0, escape: 0, slip: 0, struck: 0, grip: 0, padX: 0, knob: 0, wheel: 0, wave: 0 };
    const think = () => {
      const t = s.t; me.wave = 0.22 * Math.sin(t * 2.3) + 0.12 * Math.sin(t * 5.1);
      if (!me.escape && s.x > ESCAPE[0]) me.escape = 1; if (me.escape === 1 && (s.cue === 'hot' || s.cue === 'slow') && s.x > ESCAPE[0] + 1) { me.escape = 2; me.saw = t; } if (me.escape === 2 && t - me.saw > 0.32) me.escape = 3; if (me.escape === 3 && s.width < 5.1) me.escape = 4;
      const pace = !s.coins ? 0 : s.width < 3.6 && s.x < 70 ? (me.pace > 0 ? 1.2 : 0) : me.escape === 1 || me.escape === 2 ? 2.0 : me.escape === 3 ? 4.6 : 3.05 + me.wave; me.pace += (pace - me.pace) * 0.12; if (s.on || me.x > 2) me.x = Math.min(72.6, me.x + me.pace / FPS);
      if (t - me.looked > 0.45 && s.width && s.x < 70) { me.looked = t; if (me.escape === 1) me.want = 0.80; else if (me.escape === 3) me.want = phone ? 0.44 : 0.30; else if (me.escape !== 2 && Math.abs(4.75 - s.width) > 0.22) me.want = clamp(s.current + 0.13 * (4.75 - s.width), 0.3, 0.75); }
      if (!me.slip && s.x > SLIP) { me.slip = 1; me.rod = true; me.until = t + 3; } if (me.slip === 1 && s.cue === 'touch') { me.slip = 2; me.rod = false; me.dab = t + 1.6; }
      if (me.rod && t > me.until) me.rod = false; else if (!me.rod && s.on && t > me.dab && s.lit && s.ring - s.x < 0.5) { me.rod = true; me.until = t + 0.085; me.dab = t + 0.45; } // (as the ring says)
    };
    let down = false, eaten = false, held = false;
    const play = async () => {
      if (s.phase === 'countdown') { if (!phone) { const at = [860, 380], u = ease((n - me.began) / 60); await go(from[0] + (at[0] - from[0]) * u, from[1] + (at[1] - from[1]) * u); } return; }
      if (s.phase !== 'running') { if (phone) for (const id of [1, 2, 3]) await lift(id); else { if (down) { await page.mouse.up(); down = false; } mouse.seen = false; } return; }
      think(); me.ran = (me.ran || 0) + 1; const lateStrike = me.ran > 72; // (it reads the first word; the rules' clock waits for the arc)
      if (!phone) {
        if (s.on) { const [at, gear] = await hand(); await go(Math.max(2, mouse.x - (me.x - at) / gear), 380 + 6 * me.wave); } mouse.seen = !s.on;
        if (lateStrike && !me.struck) { me.struck = me.ran; await page.mouse.down(); down = true; return; } if (down && !held && me.struck && me.ran - me.struck > 7) { await page.mouse.up(); down = false; }
        if (me.rod && !held && !down) { await page.mouse.down(); down = held = true; } else if (!me.rod && held) { await page.mouse.up(); down = held = false; }
        if (n - me.wheel > 5 && Math.abs(me.want - s.current) > 0.025) { me.wheel = n; await page.mouse.wheel(0, me.want > s.current ? -100 : 100); } return;
      }
      if (!places) places = { pad: await box('.carry:visible'), rod: await box('.hands .act.main:visible'), track: await page.locator('.fader:visible').evaluate((el) => { const r = el.getBoundingClientRect(), foot = parseFloat(getComputedStyle(el).paddingBottom); return [r.x + r.width / 2, r.y + (r.height - foot) / 2, r.width, r.height - foot]; }) }; const { pad, rod, track } = places, knob = track, right = pad[0] + pad[2] / 2 - 20;
      if (lateStrike && !me.struck) { me.struck = me.ran; me.padX = right; me.at = 0; await put(1, right, pad[1] + 6); return; } if (!me.struck) return;
      if (me.grip) { if (n >= me.grip) { me.grip = 0; me.padX = right; me.at = me.x; await put(1, right, pad[1] + 6); } } else { const [at] = await hand(), x = me.padX - (me.x - at) / 0.30; if (x < pad[0] - pad[2] / 2 + 2) { await lift(1); me.grip = n + 14; me.x = s.x; } else { me.padX = x; await drag(1, x, pad[1] + 6 + 3 * me.wave); } } // (the rings hold the hand back a little, so it looks where the torch is)
      // the left thumb: on the rod, and between two dabs over to the slider
      if (me.rod && !fingers.has(2)) { await lift(3); await put(2, rod[0] + 4, rod[1] + 6); } else if (!me.rod && fingers.has(2)) await lift(2);
      const away = Math.abs(me.want - s.current) > 0.03; if (!fingers.has(2) && !fingers.has(3) && away && !me.rod && (s.ring - s.x > 0.95 || me.dab - s.t > 0.38)) { me.c0 = s.current; me.knobY = track[1] + track[3] / 2 - s.current * track[3]; me.since = n; await put(3, knob[0], me.knobY); } else if (fingers.has(3)) { const u = ease((n - me.since) / 14); await drag(3, knob[0], me.knobY - (me.want - me.c0) * track[3] * u); if (n - me.since > 18) await lift(3); }
    };

    /* ---------- the film ---------- */
    const red = await box(AT.start); let pressed = false, released = false;
    while (after < END * FPS && n < 75 * FPS) {
      if (s.phase === 'start') { const t = n / FPS, u = ease((t - 0.7) / 0.9); if (!phone) await go(from[0] + (red[0] + 12 - from[0]) * u, from[1] + (red[1] + 10 - from[1]) * u); if (!pressed && t >= START) { pressed = true; if (phone) await put(1, red[0] + 6, red[1] + 6); else await page.mouse.down(); } if (pressed && !released && t >= START + 0.12) { released = true; if (phone) await lift(1); else await page.mouse.up(); me.began = n; from = [mouse.x, mouse.y]; } }
      else await play();
      s = await page.evaluate((hands) => window.__film.step(hands), shown()); if (s.phase === 'done') after++;
      if (!DRY && n % EVERY === 0) { const picture = await page.screenshot({ type: 'jpeg', quality: 96, animations: 'allow' }); if (!ff.stdin.write(picture)) await new Promise((next) => ff.stdin.once('drain', next)); } n++; if (n % 600 === 0) console.log(`${n} frames, ${s.phase}, ${s.x.toFixed(1)} mm`);
    }
    ff?.stdin.end(); await ended; const result = await page.hooks((p) => p.result), sound = await page.evaluate(() => window.__film.sound());
    const pcm = Buffer.from(sound.pcm, 'base64'), head = Buffer.alloc(44); head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(48000, 24); head.writeUInt32LE(192000, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(pcm.length, 40); fs.writeFileSync(wav, Buffer.concat([head, pcm]));
    if (!DRY) { const joined = spawnSync(FF, ['-y', '-loglevel', 'error', '-i', silent, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' }); if (joined.status) throw new Error('sound and picture were not joined'); fs.unlinkSync(silent); fs.unlinkSync(wav); }
    console.log(JSON.stringify({ frames: n, seconds: +(n / FPS).toFixed(2), result, peak: sound.peak, rms: sound.rms, errors: page.errors })); console.log(sound.events.map((e) => e.join(' ')).join(' | ')); console.log(sound.said.map((e) => e.join(' ')).join(' | ')); console.log(sound.heard.join(' '));
  } finally { await lab.close(); }
})().catch((error) => { console.log('FAILED', error); process.exitCode = 1; });
