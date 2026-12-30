// The guitars inside the plays' shared frame, one short headless Chrome: sound through the frame's own master and limiter (audio.js), and the strings,
// frets and lever of the project page's models (models.js) where guitar-map.js says they are. Files that are not in this checkout yet are read from the
// branch that has them. Usage: node guitar-frame.cjs [branch]   (PLAYWRIGHT_MODULE set, TMP on E:)
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process'), { chromium } = require(process.env.PLAYWRIGHT_MODULE);
const ROOT = path.resolve(__dirname, '../..'), BRANCH = process.argv[2] || 'play-shell', TYPES = { '.js': 'text/javascript', '.json': 'application/json' };
const MAP = '{"imports":{"three":"/vendor/three/0.185.0/build/three.module.min.js","three/addons/":"/vendor/three/0.185.0/examples/jsm/"}}';
const page0 = () => { const m = /<script type="importmap">([\s\S]*?)<\/script>/.exec(fs.readFileSync(path.join(ROOT, 'experience.html'), 'utf8')); return `<!doctype html><base href="/"><script type="importmap">${m ? m[1] : MAP}</script><button id=b style="width:200px;height:200px">play</button>`; };
const server = http.createServer((q, r) => {
  const url = decodeURIComponent(q.url.split('?')[0]); if (url === '/') { r.setHeader('content-type', 'text/html'); return r.end(page0()); }
  const f = path.join(ROOT, url); r.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); if (!f.startsWith(ROOT)) { r.statusCode = 403; return r.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isFile()) return fs.createReadStream(f).pipe(r);
  try { r.end(execFileSync('git', ['-C', ROOT, 'show', `${BRANCH}:${url.slice(1)}`], { maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] })); } catch { r.statusCode = 404; r.end(); }
});
(async () => {
  await new Promise((go) => server.listen(0, '127.0.0.1', go)); const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=user-gesture-required'] }), page = await (await browser.newContext({ hasTouch: true })).newPage(), errors = [];
  page.on('console', (m) => m.type() === 'error' && !/favicon/.test(m.location()?.url || '') && errors.push(`${m.text()} ${m.location()?.url || ''}`)); page.on('pageerror', (e) => errors.push(String(e)));
  try {
    await page.goto(base);
    const loud = await page.evaluate(async () => { // the same strums straight out, and through the frame: how loud, how much of it pressed
      const { guitarSound } = await import('/play/20270119/guitar-voice.js'), { createAudio } = await import('/play/20270119/audio.js'), { GUITARS } = await import('/play/20270119/guitar-map.js'), pickups = GUITARS.telecaster.pickups, rate = 48000, n = 3 * rate, out = {};
      const chord = (v, delay) => [0, 2, 2, 1, 0, 0].map((f, s) => ({ t: 'pluck', s, f, v, d: delay + 0.012 * s })), lists = { 'one note': [{ t: 'pluck', s: 3, f: 5, v: 0.72, d: 0.3 }], 'a strum': chord(0.72, 0.3), 'the hardest strum, neck pickup': [{ t: 'control', pickup: 2 }, ...chord(1, 0.3)] };
      const dB = (v) => +(20 * Math.log10(v + 1e-12)).toFixed(1), told = (x) => { let top = 0, sum = 0; for (let i = 0.5 * rate; i < 2 * rate; i++) sum += x[i] * x[i]; for (const v of x) top = Math.max(top, Math.abs(v)); return { peak: dB(top), average: dB(Math.sqrt(sum / (1.5 * rate))) }; };
      for (const [name, list] of Object.entries(lists)) { out[name] = {};
        for (const way of ['alone', 'in the frame']) {
          const context = new OfflineAudioContext(2, n, rate), audio = way === 'alone' ? null : createAudio({ context, on: true }), sound = guitarSound(audio ? { pickups, audio } : { pickups, context }); await sound.unlock(); sound.send(list);
          context.suspend(0.128).then(() => setTimeout(() => context.resume(), 80)); // (a halt, so that what waited for the running context has reached the audio thread)
          out[name][way] = told((await context.startRendering()).getChannelData(0));
        } }
      return out;
    });
    const models = await page.evaluate(async () => {
      const THREE = await import('three'), { createModels } = await import('/play/20270119/models.js'), M = await import('/play/20270119/guitar-map.js'), out = {}, abort = new AbortController(), kept = [];
      const models = createModels({ own: (x) => { kept.push(x); return x; }, signal: abort.signal, renderer: null });
      for (const key of ['telecaster', 'education']) {
        const model = await models.detail(key), g = M.guitar(key); model.root.scale.setScalar(0.37); model.root.position.set(1.2, 0.8, -0.6); model.root.updateWorldMatrix(true, true); let across = 0, along = 0, hidden = 0;
        for (let s = 0; s < 6; s++) { const mesh = model.node(`string_${s + 1}`), at = mesh.geometry.attributes.position, v = new THREE.Vector3(), rings = new Map(); if (!mesh.visible) hidden++;
          for (let i = 0; i < at.count; i++) { const p = M.fromPackage(g, model.root.worldToLocal(mesh.localToWorld(v.fromBufferAttribute(at, i))).toArray()), u = M.uAt(g, p[0]); if (u < 0 || u > 1) continue; const k = p[0].toFixed(3), r = rings.get(k) || rings.set(k, []).get(k); r.push(p[2]); }
          for (const [k, r] of rings) if (r.length > 3) across = Math.max(across, Math.abs((Math.min(...r) + Math.max(...r)) / 2 - M.stringPoint(g, s, M.uAt(g, Number(k)))[2])); }
        for (let n = 1; n <= 22; n++) { const mesh = model.node(`fret_${String(n).padStart(2, '0')}`), p = model.root.worldToLocal(new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3())); if (!mesh.visible) hidden++; along = Math.max(along, Math.abs(M.fromPackage(g, p.toArray())[0] - M.fretX(g, n))); }
        // a finger at every string and fret, seen by a camera at a slant, through the model's place, turn and size in the world (as guitar.md writes it)
        model.root.quaternion.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, -0.7, 1.4))); model.root.updateWorldMatrix(true, true);
        const eye = M.toPackage(g, [0.3, 1.6, 0.7]), from = model.root.localToWorld(new THREE.Vector3(...eye)), back = model.root.matrixWorld.clone().invert(); let missed = 0;
        for (let s = 0; s < 6; s++) for (let n = 0; n <= 22; n++) { const [x, y, z] = M.stringPoint(g, s, M.fingerU(n)), to = model.root.localToWorld(new THREE.Vector3(...M.toPackage(g, [x, y, z]))), ray = new THREE.Ray(from.clone(), to.clone().sub(from).normalize()).applyMatrix4(back), hit = M.locate(g, M.sight(g, M.fromPackage(g, ray.origin.toArray()), M.wayFromPackage(ray.direction.toArray()))); if (hit.string !== s || hit.fret !== n) missed++; }
        const lever = model.node('lever'), foot = M.toPackage(g, g.controls.leverFoot), tip = M.toPackage(g, g.controls.leverTip), leans = M.LEVER.map((a) => { const [x, z] = [tip[0] - foot[0], tip[2] - foot[2]]; return +(Math.atan2(x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)) * 180 / Math.PI).toFixed(1); });
        out[key] = { 'strings off the map, in gaps': +(across / M.gapAt(g, 1)).toFixed(4), 'frets off the map, in their own space': +(along / (M.fretX(g, 21) - M.fretX(g, 22))).toFixed(4), 'fingers of 138 that hit another place': missed, hidden, lever: Boolean(lever?.visible), leans, parts: ['knob_volume', 'knurl_volume', 'knob_tone', 'knurl_tone', 'lever_tip'].filter((n) => model.node(n)).length };
      }
      abort.abort(); return out;
    });
    const before = await page.evaluate(async () => { const { createAudio } = await import('/play/20270119/audio.js'), { guitarSound } = await import('/play/20270119/guitar-voice.js'), { GUITARS } = await import('/play/20270119/guitar-map.js'); window.audio = createAudio({ on: false }); window.sound = guitarSound({ pickups: GUITARS.telecaster.pickups, audio: window.audio }); window.sound.send([{ t: 'pluck', s: 2, f: 2, v: 0.7 }]); document.querySelector('#b').addEventListener('click', () => window.audio.set(true)); return window.sound.state; });
    await page.tap('#b'); await page.waitForFunction(() => window.sound.state === 'running' && window.sound.way, null, { timeout: 5000 });
    const after = await page.evaluate(async () => { const s = { state: window.sound.state, way: window.sound.way, running: window.audio.running }; window.sound.dispose(); await new Promise((go) => setTimeout(go, 100)); s.left = window.sound.state; s.context = window.audio.context.state; window.audio.dispose(); await new Promise((go) => setTimeout(go, 200)); s.closed = window.audio.context.state; return s; });
    console.log(JSON.stringify({ loud, models, before, after, errors }, null, 1));
  } finally { await browser.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
