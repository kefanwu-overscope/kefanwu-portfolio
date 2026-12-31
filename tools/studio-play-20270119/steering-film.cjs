// A film of CONE RUSH, stepped by hand, sixty pictures a second, with the play's own sound (as brake-film.cjs does it).
// PLAYWRIGHT_MODULE=... FFMPEG=... node steering-film.cjs <out.mp4> desk|phone [every]     every: only each n-th picture, as PNG files beside out (a trial)
// The start screen, the count, the first lap, the last lap and the result. The driver sees the road late and errs a little, as the core's bot does,
// but what he wants goes through real arrow keys, or on the phone through a real finger on the steering pad. ['skip', seconds]: left out in the dark.
const path = require('node:path'), fs = require('node:fs'), { spawn, spawnSync } = require('node:child_process'), { bench, AT } = require('../play-tests/browser.cjs'), { showKeys } = require('./film-keys.cjs'); // KEYS=1: a small picture of the keys in the film
const [out, size = 'desk', every = '0'] = process.argv.slice(2), trial = +every, FFMPEG = process.env.FFMPEG || 'ffmpeg', FPS = 60, view = { desk: { width: 1440, height: 900 }, phone: { width: 390, height: 844, touch: true, scale: 2 } }[size];
// [what, seconds of film] ; skip: seconds of the lap left out, in the dark
const PLAN = process.env.PLAN ? JSON.parse(process.env.PLAN) : [['start', 3.0], ['count', 2.6], ['run', 26.0], ['skip', 26.5], ['run', 27.5], ['end', 6.0]], DARK = 0.22, RATE = 48000;
const SEED = process.env.SEED || { desk: 24, phone: 12 }[size], SKILL = +(process.env.SKILL || { desk: 0.9, phone: 0.85 }[size]), seconds = PLAN.reduce((a, [what, s]) => a + (what === 'skip' ? 0 : s), 0);
(async () => {
  const lab = await bench(), page = await lab.open(`play=steering&seed=${SEED}&project=none&room=0`, view, (page) => page.addInitScript(({ seconds, RATE }) => {
    // the play's sound goes into an offline context that is stopped at every picture
    const Real = window.OfflineAudioContext; window.AudioContext = function () { const c = new Real(2, Math.round((seconds + 0.1) * RATE), RATE); c.goOn = () => Real.prototype.resume.call(c); c.resume = () => Promise.resolve(); c.close = () => Promise.resolve(); window.__sound = c; return c; };
  }, { seconds, RATE }));
  let ffmpeg = null, silent = out.replace(/\.mp4$/, '.silent.mp4'), wav = out.replace(/\.mp4$/, '.wav');
  try {
    await page.route('**/steer-hold-here.mjs', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, '../play-tests/steer-hold.mjs'), 'utf8').replace(/^import .*$/gm, '').replace(/^if \(process[\s\S]*$/m, '') })); await page.phase('start'); await page.settled(); await page.evaluate(async ([SKILL, keys, seed, hand]) => {
      const { bot, course, gripAt } = await import('/play/20270204/steering-core.js'); let him = bot(SKILL, { keys });
      if (hand) { /* HAND=1: the player of steer-hold.mjs, two keys, everything seen 0.22 s late */ const { fingers } = await import('/steer-hold-here.mjs'), { route } = course(), one = fingers(seed, hand), turned = (d) => Math.atan2(Math.sin(d), Math.cos(d)); let s0 = null; const look = (car) => one(car, (x, y, h, ahead) => { const [s, off] = route.find(x, y, s0, 14); return { off, wrong: turned(h - route.at(s).heading), bend: route.at(s + ahead).bend }; }, (v) => gripAt(v)); him = ({ car }) => { s0 = route.find(car.x, car.y, s0, 14)[0]; look(car); return { key: look(car) }; }; }
      window.__see = () => { const p = window.__exp.play, s = p.state; if (!s?.car) return { phase: p.phase }; return { phase: p.phase, done: s.done, ...(p.phase === 'running' && !s.done ? him(s) : {}) }; };
      const dark = document.createElement('div'); dark.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:9999'; document.body.append(dark); window.__dark = dark;
      // what CSS moves goes by the film's clock
      const clocks = new Map(); window.__css = (ms) => { for (const a of document.getAnimations()) { if (!clocks.has(a)) { clocks.set(a, a.currentTime || 0); a.pause(); } const t = clocks.get(a) + ms, end = a.effect.getComputedTiming().endTime; clocks.set(a, t); if (t >= end && end !== Infinity) a.finish(); else a.currentTime = t; } };
      const p = window.__exp.play; p.manual(true); document.querySelector('.rh .tools [data-do="sound"]').click(); p.context.audio.set(true);
    }, [SKILL, !view.touch, +SEED, process.env.HAND ? { look: 0.5, tau: 0.1, home: 0.07, exact: 0.1 } : null]);
    const cdp = await page.context().newCDPSession(page), total = Math.round(seconds * FPS), sounding = await page.evaluate(() => !!window.__sound);
    const paint = process.env.KEYS ? await showKeys(page) : null;
    // ---- real keys, and on the phone one real finger on the glass
    const down = new Set(), key = async (code, on) => { if (on === down.has(code)) return; if (on) { down.add(code); await page.keyboard.down(code); } else { down.delete(code); await page.keyboard.up(code); } }; let at = null, pad = null;
    const glass = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }), finger = async (to) => { if (!to) { if (at) await glass('touchEnd'); at = null; return; } const p = { x: Math.round(to[0]), y: Math.round(to[1]), id: 1 }; if (!at) await glass('touchStart', p); else if (at.x !== p.x || at.y !== p.y) await glass('touchMove', p); at = p; };
    let waited = 0; const drive = async () => { const s = await page.evaluate(() => window.__see()); if (view.touch && !pad && s.phase === 'countdown' && ++waited > 100) { const b = await page.locator('.pad').first().boundingBox(); if (b && b.y + b.height <= view.height) pad = b; }
      if (s.phase !== 'running' || s.done) { if (at && s.done) await finger(null); for (const k of [...down]) await key(k, false); return; }
      if (view.touch) { if (pad) await finger([pad.x + pad.width * (0.5 + 0.38 * s.steer), pad.y + pad.height * 0.55]); return; } await key('ArrowLeft', s.key < 0); await key('ArrowRight', s.key > 0); if (paint) await paint(down); };
    if (!trial) { fs.mkdirSync(path.dirname(out), { recursive: true }); ffmpeg = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '4500k', '-bufsize', '9000k', '-vf', 'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', silent], { stdio: ['pipe', 'inherit', 'inherit'] }); }
    if (sounding) await page.evaluate(() => { const c = window.__sound; window.__next = (t) => c.suspend(t); window.__at = window.__next(1 / 60); window.__whole = c.startRendering(); return window.__at; });
    let n = 0; const log = [];
    for (let k = 0; k < PLAN.length; k++) {
      const [what, s] = PLAN[k];
      if (what === 'skip') { await page.evaluate(() => window.__exp.play.context.audio.set(false)); for (let i = 0; i < Math.round(s * FPS); i++) { await drive(); await page.evaluate((draw) => window.__exp.play.step(1 / 60, { draw }), i % 4 === 0); } log.push(await page.evaluate(() => { const p = window.__exp.play; p.context.audio.set(true); return `left out to ${p.state.time.toFixed(1)} s`; })); continue; }
      if (what === 'count') { if (view.touch) { const b = await page.locator(AT.start).boundingBox(); await finger([b.x + b.width / 2, b.y + b.height / 2]); await finger(null); } else await page.keyboard.press('Enter'); }
      const many = Math.round(s * FPS), cutIn = PLAN[k - 1]?.[0] === 'skip', cutOut = PLAN[k + 1]?.[0] === 'skip';
      for (let i = 0; i < many; i++, n++) {
        const t = i / FPS; if (what !== 'start') await drive();
        const dark = Math.max(cutIn ? 1 - t / DARK : 0, cutOut ? 1 - (s - t) / DARK : 0, 0);
        await page.evaluate(({ dark, last, next }) => { window.__exp.play.step(1 / 60); window.__css(1000 / 60); window.__dark.style.opacity = dark; if (!window.__sound) return null; if (last) { window.__sound.goOn(); return null; } const at = window.__next(next); window.__sound.goOn(); return at; }, { dark: Math.min(1, dark), last: n >= total - 1, next: (n + 2) / FPS });
        if (trial ? n % trial === 0 : true) { if (trial) { await page.screenshot({ path: out.replace(/\.mp4$/, `-${String(n).padStart(4, '0')}.png`), animations: 'allow' }); } else { /* (the short way forgets a phone's two dots for one) */ const picture = view.scale ? await page.screenshot({ type: 'jpeg', quality: 96, animations: 'allow' }) : Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 96 })).data, 'base64'); if (!ffmpeg.stdin.write(picture)) await new Promise((go) => ffmpeg.stdin.once('drain', go)); } }
      }
      log.push(await page.evaluate((what) => { const p = window.__exp.play, s = p.state; return `${what}: ${p.phase} t ${s.time?.toFixed(1)} cones ${s.hits} missed ${s.missed}`; }, what));
    }
    console.log(log.join('\n')); console.log('pictures', n, 'errors', page.errors);
    if (sounding) { const pcm = await page.evaluate(async () => { const b = await window.__whole, l = b.getChannelData(0), r = b.getChannelData(1), x = new Int16Array(2 * l.length); let peak = 0; for (let i = 0; i < l.length; i++) { peak = Math.max(peak, Math.abs(l[i])); x[2 * i] = 32767 * Math.max(-1, Math.min(1, l[i])); x[2 * i + 1] = 32767 * Math.max(-1, Math.min(1, r[i])); } const bytes = new Uint8Array(x.buffer); let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return { peak, data: btoa(s) }; }); const data = Buffer.from(pcm.data, 'base64'), head = Buffer.alloc(44); head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(RATE, 24); head.writeUInt32LE(4 * RATE, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(data.length, 40); fs.writeFileSync(wav, Buffer.concat([head, data])); console.log('sound', (data.length / 4 / RATE).toFixed(2), 's, peak', pcm.peak.toFixed(3)); }
    if (ffmpeg) { ffmpeg.stdin.end(); await new Promise((go) => ffmpeg.on('close', go)); if (sounding) { spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', silent, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' }); fs.unlinkSync(silent); fs.unlinkSync(wav); } else fs.renameSync(silent, out); }
  } finally { await lab.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
