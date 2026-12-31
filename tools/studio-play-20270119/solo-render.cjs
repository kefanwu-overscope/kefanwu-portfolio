// Renders the solo game's songs with the real modules (solo-band.js, guitar-voice.js, the frame's audio.js) in one headless Chrome, through an offline audio
// context, the look-ahead running in steps of a quarter second. Writes a WAV for each song and, with STEMS=1, the solo and the band alone; STEMS=each: every part of the band alone.
// BOARD=rock: the solo through another board of the pedals than the song's own.
//   node solo-render.cjs <folder> [song ...]      PLAYWRIGHT_MODULE set, TMP on E:.  RAW=1 leaves the frame's limiter out (levels before it).
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { chromium } = require(process.env.PLAYWRIGHT_MODULE);
const ROOT = path.resolve(__dirname, '../..'), TYPES = { '.js': 'text/javascript', '.html': 'text/html' }, [folder, ...keys] = process.argv.slice(2);
const server = http.createServer((q, r) => {
  const url = q.url.split('?')[0]; if (url === '/') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><title>render</title>'); }
  if (q.method === 'POST') { const parts = []; q.on('data', (d) => parts.push(d)); q.on('end', () => { fs.writeFileSync(path.join(folder, path.basename(url)), Buffer.concat(parts)); r.end('ok'); }); return; }
  const f = path.join(ROOT, url); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r);
});
(async () => {
  fs.mkdirSync(folder, { recursive: true }); await new Promise((go) => server.listen(0, '127.0.0.1', go));
  const browser = await chromium.launch({ channel: 'chrome', headless: true }), errors = [], fresh = async () => { const page = await browser.newPage(); page.on('console', (m) => m.type() === 'error' && !/favicon/.test(m.text() + m.location().url) && errors.push(m.text())); page.on('pageerror', (e) => errors.push(String(e))); await page.goto(`http://127.0.0.1:${server.address().port}/`); return page; }; let page = await fresh(); // (a page for each render: a minute of sound at a time is enough memory)
  try {
    const all = await page.evaluate(async () => (await import('/play/20270203/solo-songs.js')).KEYS);
    for (const [i, key] of all.entries()) {
      if (keys.length && !keys.includes(key)) continue;
      for (const stem of process.env.STEMS === 'each' ? ['drum', 'bass', 'chord', 'pad'] : process.env.STEMS ? ['mix', 'solo', 'band'] : ['mix']) {
        await page.close(); page = await fresh(); const told = await page.evaluate(async ({ key, stem, raw, name, board }) => {
          const { createAudio } = await import('/play/20270203/audio.js'), { createBand, LEVEL } = await import('/play/20270203/solo-band.js'), { song } = await import('/play/20270203/solo-songs.js'), { GUITARS } = await import('/play/20270203/guitar-map.js');
          const s = song(key), rate = 48000, long = 0.06 + s.lead + s.seconds + 0.2, context = new OfflineAudioContext(2, Math.ceil(long * rate), rate); Object.defineProperty(context, 'state', { get: () => 'running' });
          let audio; if (raw) { const out = context.createGain(); out.connect(context.destination); audio = { out, ready: (build) => build({ context, out }) }; } else audio = createAudio({ context, on: true });
          const level = { ...LEVEL, ...(stem === 'solo' ? { band: 0 } : stem === 'band' ? { lead: 0 } : stem !== 'mix' ? { lead: 0, drum: 0, bass: 0, chord: 0, pad: 0, [stem]: LEVEL[stem] } : {}) }, band = createBand({ audio, pickups: GUITARS.telecaster.pickups, level, every: 0 }); band.pedals?.choose(board);
          const t0 = performance.now(); await band.load(s); const work = performance.now() - t0; while (!band.ready) await new Promise((go) => setTimeout(go, 5));
          band.start(); await new Promise((go) => setTimeout(go, 60)); const zero = band.zero;
          for (let t = 0.25; t < long - 0.1; t += 0.25) context.suspend(t).then(async () => { band.pump(); await new Promise((go) => { const c = new MessageChannel(); c.port1.onmessage = go; c.port2.postMessage(0); }); await new Promise((go) => setTimeout(go, 1)); context.resume(); });
          const buffer = await context.startRendering(), n = buffer.length, bytes = new DataView(new ArrayBuffer(44 + n * 4)), text = (at, x) => [...x].forEach((c, k) => bytes.setUint8(at + k, c.charCodeAt(0))), sides = [buffer.getChannelData(0), buffer.getChannelData(1)];
          text(0, 'RIFF'); bytes.setUint32(4, 36 + n * 4, true); text(8, 'WAVEfmt '); bytes.setUint32(16, 16, true); bytes.setUint16(20, 1, true); bytes.setUint16(22, 2, true); bytes.setUint32(24, rate, true); bytes.setUint32(28, rate * 4, true); bytes.setUint16(32, 4, true); bytes.setUint16(34, 16, true); text(36, 'data'); bytes.setUint32(40, n * 4, true);
          let top = 0; for (let k = 0; k < n; k++) for (let c = 0; c < 2; c++) { const x = sides[c][k]; top = Math.max(top, Math.abs(x)); bytes.setInt16(44 + 4 * k + 2 * c, Math.max(-1, Math.min(1, x)) * 32767, true); }
          await fetch(name, { method: 'POST', body: bytes.buffer }); band.dispose(); return { key, stem, zero, seconds: n / rate, peak: +top.toFixed(3), worked: Math.round(work) };
        }, { key, stem, raw: Boolean(process.env.RAW), board: process.env.BOARD || 'song', name: `/${i + 1}-${key}${stem === 'mix' ? '' : `-${stem}`}.wav` });
        console.log(JSON.stringify(told));
      }
    }
    if (errors.length) console.log('errors', errors);
  } finally { await browser.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
