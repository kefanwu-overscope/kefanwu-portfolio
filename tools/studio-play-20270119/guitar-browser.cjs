// One short headless Chrome: does the audio thread load the same code and play the same samples as node, does the fallback, how long is the way to
// the loudspeaker, and does the sound stay shut until the visitor's own click. Usage: node guitar-browser.cjs   (PLAYWRIGHT_MODULE set, TMP on E:)
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { chromium } = require(process.env.PLAYWRIGHT_MODULE);
const ROOT = path.resolve(__dirname, '../..'), TYPES = { '.js': 'text/javascript', '.html': 'text/html' };
const server = http.createServer((q, r) => { const url = q.url.split('?')[0]; if (url === '/') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><button id=b style="width:200px;height:200px">play</button>'); } const f = path.join(ROOT, url); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((go) => server.listen(0, '127.0.0.1', go)); const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=user-gesture-required'] }), page = await (await browser.newContext({ hasTouch: true })).newPage(), errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text())); page.on('pageerror', (e) => errors.push(String(e))); page.on('requestfailed', (q) => errors.push(`failed ${q.url()}`));
  try {
    await page.goto(base);
    const same = await page.evaluate(async () => { // the worklet, in an offline context, against the same class on the page
      const { guitarSound } = await import('/play/20270204/guitar-voice.js'), { GuitarVoice } = await import('/play/20270204/guitar-dsp.js'), { GUITARS } = await import('/play/20270204/guitar-map.js'), out = {};
      const list = [0, 2, 2, 1, 0, 0].map((f, s) => ({ t: 'pluck', s, f, v: 0.7, d: 0.02 * s })), pickups = GUITARS.telecaster.pickups, rate = 48000, n = 48000;
      const voice = new GuitarVoice(rate, { pickups }), want = new Float32Array(n); voice.handle({ t: 'control', pickup: 0, volume: 1, tone: 1, level: 1 }); list.forEach((e) => voice.handle(e)); const right = new Float32Array(n); for (let i = 0; i < n; i += 128) voice.process(want.subarray(i, i + 128), right.subarray(i, i + 128));
      for (const kind of ['worklet', 'page']) {
        const context = new OfflineAudioContext(2, n, rate); if (kind === 'page') Object.defineProperty(context, 'audioWorklet', { value: undefined });
        const sound = guitarSound({ pickups, context }); await sound.unlock(); sound.send(list); await new Promise((go) => setTimeout(go, 60)); const buffer = await context.startRendering(), got = buffer.getChannelData(0);
        let shift = 0; const first = (x) => x.findIndex((v) => Math.abs(v) > 1e-4); shift = first(got) - first(want); let off = 0, top = 0; for (let i = 0; i < n - Math.max(0, shift) - 1; i++) { off = Math.max(off, Math.abs((got[i + shift] ?? 0) - want[i])); top = Math.max(top, Math.abs(got[i])); }
        out[kind] = { way: sound.way, shift, off, top }; sound.dispose();
      }
      return out;
    });
    const shut = await page.evaluate(async () => { const { guitarSound } = await import('/play/20270204/guitar-voice.js'); window.heard = []; for (const n of ['pointerdown', 'pointerup']) document.addEventListener(n, () => window.heard.push([Math.round(performance.now()), n]), true); window.sound = guitarSound({ pickups: (await import('/play/20270204/guitar-map.js')).GUITARS.telecaster.pickups, onstate: (s) => window.heard.push([Math.round(performance.now()), s]) }); window.sound.guard(document.body); window.sound.send([{ t: 'pluck', s: 5, f: 0, v: 0.7 }]); return window.sound.state; });
    const t0 = await page.evaluate(() => Math.round(performance.now())); await page.tap('#b'); await page.waitForFunction(() => window.sound.state === 'running', null, { timeout: 5000 });
    const open = await page.evaluate(() => ({ state: window.sound.state, way: window.sound.way, delay: window.sound.delay, heard: window.heard })); await page.waitForTimeout(400);
    const later = await page.evaluate(() => ({ delay: window.sound.delay })); const files = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => `${r.name.split('/').pop()} ${r.initiatorType} ${r.decodedBodySize}`));
    const end = await page.evaluate(async () => { window.sound.dispose(); await new Promise((go) => setTimeout(go, 150)); return window.sound.state; });
    console.log(JSON.stringify({ same, shut, clickAt: t0, open, later, end, files, errors }, null, 1));
  } finally { await browser.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
