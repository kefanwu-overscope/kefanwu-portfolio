// How long the hall and each game take to come, on a line of a visitor's kind and with nothing kept from before. At the end it names what is over the limits (and ends with 1): playable in 3 s at 25 Mbit/s, 5 s at 10, 1.5 s for who stood there; no row of more than 4 requests; no more than 0.7 s of standing still for shaders.
//   node load-measure.cjs <where> <line> [games|hall|all] [out.json] [--stood 3] [--best 2]
// where: live, or the folder of a checkout (served here over HTTP/2, packed and labelled as the site's host does it); line: 25, 10, phone, off
// --best n: measured n times, the quickest counts (another program on the same computer only ever makes it slower)
// --stood n: somebody stands before the machine for n seconds first (the hall says so by walking there), then clicks.
// Every game has a browser of its own, so no file and no shader is there. The line is slowed when the hall stands and has gone quiet; `hall` slows it from the first byte.
const http2 = require('node:http2'), zlib = require('node:zlib'), fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
let spki = '';
const LINES = { 25: { mbit: 25, wait: 40 }, 10: { mbit: 10, wait: 60 }, phone: { mbit: 1.6, wait: 150, phone: true }, off: null };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.gz': 'application/gzip', '.m4a': 'audio/mp4', '.ico': 'image/x-icon', '.wasm': 'application/wasm' };
async function serve(root) {
  const keys = path.join(process.env.TEMP || '.', 'load-measure'); fs.mkdirSync(keys, { recursive: true });
  if (!fs.existsSync(`${keys}/c.pem`)) execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '3000', '-subj', '//CN=localhost', '-keyout', `${keys}/k.pem`, '-out', `${keys}/c.pem`], { stdio: 'ignore' });
  const rules = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')).headers.map(({ source, headers }) => [new RegExp(`^${source.replace(/[.+?^${}()|[\]\\]/g, (c) => (c === '(' || c === ')' || c === '|' ? c : `\\${c}`)).replace(/:path\\?\*/g, '.*').replace(/:\w+/g, '[^/]+')}$`), headers]);
  spki = require('node:crypto').createHash('sha256').update(new (require('node:crypto').X509Certificate)(fs.readFileSync(`${keys}/c.pem`)).publicKey.export({ type: 'spki', format: 'der' })).digest('base64');
  const packed = new Map(), server = http2.createSecureServer({ key: fs.readFileSync(`${keys}/k.pem`), cert: fs.readFileSync(`${keys}/c.pem`), allowHTTP1: true }, (request, response) => {
    const name = decodeURIComponent(new URL(request.url, 'https://x').pathname), file = path.join(root, name), type = TYPES[path.extname(file)] || 'application/octet-stream';
    if (!file.startsWith(path.resolve(root) + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404); response.end(); return; }
    const small = /text|javascript|json|svg/.test(type), rule = rules.find(([test]) => test.test(name));
    if (!packed.has(file)) { const raw = fs.readFileSync(file); packed.set(file, small ? zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }) : raw); }
    response.writeHead(200, { 'Content-Type': type, 'Cache-Control': rule?.[1].find((one) => one.key === 'Cache-Control')?.value || 'public, max-age=0, must-revalidate', ...(small ? { 'Content-Encoding': 'br' } : {}) }); response.end(packed.get(file));
  });
  return new Promise((yes) => server.listen(0, '127.0.0.1', () => yes({ base: `https://localhost:${server.address().port}`, stop: () => server.close() })));
}
// in the page, before anything of it runs: what holds the thread, what the graphics card is asked to do and how long that stops everything
const spy = () => {
  const told = window.__load = { long: [], shaders: 0, wait: 0, pictures: 0, upload: 0, decode: 0, phases: [], first: null };
  try { new PerformanceObserver((list) => { for (const one of list.getEntries()) told.long.push([one.startTime, one.duration]); }).observe({ type: 'longtask', buffered: true }); } catch {}
  const gl = WebGL2RenderingContext.prototype, timed = (name, key, count) => { const real = gl[name]; gl[name] = function (...given) { const from = performance.now(), out = real.apply(this, given); told[key] += performance.now() - from; if (count) told[count]++; return out; }; };
  timed('getProgramParameter', 'wait'); timed('getProgramInfoLog', 'wait'); timed('linkProgram', 'wait', 'shaders'); timed('texImage2D', 'upload', 'pictures'); timed('texSubImage2D', 'upload'); timed('generateMipmap', 'upload'); timed('compressedTexSubImage2D', 'upload');
  let last = null; const look = () => { const phase = window.__exp?.play?.phase ?? null, hud = !!document.querySelector('.play-hud'), key = `${phase}/${hud ? 'hud' : ''}`; if (key !== last) { last = key; told.phases.push([performance.now(), key]); } requestAnimationFrame(look); }; requestAnimationFrame(look);
};
// The visitor's line: everything goes through a small proxy here that lets so many bytes through a second and holds each for the way there and back. (Not the browser's own limit,
// Network.emulateNetworkConditions: with sixty and more requests at once that one now and then lets none of them go on, on any site.)
async function lineOf() {
  const net = require('node:net'), queue = []; let line = null, free = 0, timer = null;
  const pump = () => { timer = null; const now = performance.now(); while (queue.length && queue[0].at <= now) { const one = queue.shift(); if (one.part) { if (!one.to.destroyed) one.to.write(one.part); one.from.held -= one.part.length; if (one.from.held < 2e5 && one.from.isPaused()) one.from.resume(); } else one.to.end(); } if (queue.length) timer = setTimeout(pump, Math.max(0, Math.min(4, queue[0].at - now))); };
  const send = (from, to, part) => { const now = performance.now(); if (!line) { queue.push({ at: now, from, to, part }); } else for (let i = 0; i < (part ? part.length : 1); i += 1460) { const piece = part?.subarray(i, i + 1460); free = Math.max(free, now) + (piece ? piece.length * 8 / line.mbit / 1000 : 0); queue.push({ at: free + line.wait, from, to, part: piece }); } if (part) { from.held = (from.held || 0) + part.length; if (from.held > 1.5e6) from.pause(); } timer ??= setTimeout(pump, 0); };
  const server = net.createServer((client) => { client.on('error', () => {}); client.once('data', (head) => { const [, host, port] = /^CONNECT ([^:]+):(\d+)/.exec(String(head)) || []; if (!host) { client.end('HTTP/1.1 405 No\r\n\r\n'); return; }
    const away = net.connect({ host, port: Number(port), family: 4 }, () => { setTimeout(() => client.write('HTTP/1.1 200 OK\r\n\r\n'), line ? line.wait : 0); }); away.on('error', () => client.destroy()); client.on('data', (part) => away.write(part)); client.on('close', () => away.destroy()); away.on('data', (part) => send(away, client, part)); away.on('end', () => send(away, client, null)); }); });
  await new Promise((yes) => server.listen(0, '127.0.0.1', yes)); return { address: `http://127.0.0.1:${server.address().port}`, set(next) { line = next; }, stop: () => server.close() };
}
function chain(list, end) { // the longest row of requests of which each began after the one before had ended: how many times the way is gone there and back
  const row = []; let one = list.filter((r) => r.end !== null && r.end <= end + 5).sort((a, b) => b.end - a.end)[0]; while (one) { row.unshift(one); const from = one.start; one = list.filter((r) => r.end !== null && r.end <= from + 1 && !row.includes(r)).sort((a, b) => b.end - a.end)[0]; if (one && from - one.end > 1500) break; } return row;
}
async function measure({ base, line, game, stood = 0 }) {
  const trusted = base.startsWith('https://localhost') ? [`--ignore-certificate-errors-spki-list=${spki}`] : []; // (with a certificate it does not trust, Chrome keeps no file: every one of them would come twice)
  const way = await lineOf(), slow = async (cdp, now) => way.set(now);
  const { chromium } = require(process.env.PLAYWRIGHT_MODULE), browser = await chromium.launch({ channel: 'chrome', headless: true, proxy: { server: way.address, bypass: '<-loopback>' }, args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=d3d11', '--disable-quic', ...trusted] });
  try {
    const phone = !!line?.phone; let gone; const crash = new Promise((_, no) => { gone = no; }); crash.catch(() => {}); return await Promise.race([crash, new Promise((_, no) => setTimeout(() => no(new Error('not there after 100 s')), 100000).unref?.()), (async () => { const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: phone ? 2 : 1, hasTouch: phone, isMobile: phone }), page = await context.newPage(); page.on('crash', () => gone(new Error('the page crashed'))); const cdp = await context.newCDPSession(page); page.setDefaultTimeout(90000);
    const errors = []; page.on('pageerror', (e) => errors.push(e.message.slice(0, 200))); page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    await page.addInitScript(spy); await page.addInitScript(() => { try { localStorage.setItem('kw_snd', 'off'); } catch {} });
    const seen = new Map(); await cdp.send('Network.enable'); let zero = null;
    cdp.on('Network.requestWillBeSent', (e) => { if (/^https?:/.test(e.request.url)) { zero ??= e.timestamp; seen.set(e.requestId, { url: e.request.url, start: (e.timestamp - zero) * 1000, end: null, bytes: 0, by: e.initiator?.type }); } });
    cdp.on('Network.responseReceived', (e) => { const one = seen.get(e.requestId); if (one && (e.response.fromDiskCache || e.response.fromPrefetchCache)) one.kept = true; });
    cdp.on('Network.requestServedFromCache', (e) => { const one = seen.get(e.requestId); if (one) one.kept = true; });
    cdp.on('Network.loadingFinished', (e) => { const one = seen.get(e.requestId); if (one) { one.end = (e.timestamp - zero) * 1000; one.bytes = e.encodedDataLength; } }); cdp.on('Network.loadingFailed', (e) => { const one = seen.get(e.requestId); if (one) { one.end = (e.timestamp - zero) * 1000; one.failed = e.errorText; } });
    if (phone) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    if (game === 'hall') await slow(cdp, line);
    await page.goto(`${base}/experience.html`, { waitUntil: 'commit' });
    const origin = await page.evaluate(() => performance.timeOrigin + performance.now()), now = () => page.evaluate(() => performance.now());
    if (game === 'hall') {
      await page.waitForFunction(() => window.__exp?.state === 'hall'); const at = await page.evaluate(() => performance.getEntriesByName('arcade-ready')[0].startTime); const list = [...seen.values()].filter((r) => !r.kept), before = list.filter((r) => r.end !== null && r.end <= at);
      let count = -1; while (count !== seen.size) { count = seen.size; await page.waitForTimeout(2500); } const all = [...seen.values()];
      return { game, ready: Math.round(at), bytes: before.reduce((a, r) => a + r.bytes, 0), requests: before.length, all: all.reduce((a, r) => a + r.bytes, 0), row: chain(before, at).map((r) => short(r.url)), errors, told: await tell(page, 0, at) };
    }
    await page.waitForFunction(() => window.__exp?.state === 'hall' && window.__exp.rested); let count = -1; while (count !== seen.size) { count = seen.size; await page.waitForTimeout(1500); }
    await slow(cdp, line); const known = new Set(seen.keys());
    // (somebody walks up to the machine and stands there; the place is the hall's own for that game)
    if (stood) { await page.evaluate(async (key) => { const { walk } = window.__exp; const place = walk.hall.places.find((one) => one.game === key); await walk.go(place.id); }, game); await page.waitForTimeout(stood * 1000); }
    const click = await page.evaluate((key) => { const at = performance.now(); Object.assign(window.__load, { shaders: 0, wait: 0, pictures: 0, upload: 0, phases: [], long: [] }); const spot = window.__exp.walk && key; window.__clicked = window.__exp.gate.open(spot, { walk: false }); return at; }, game);
    await page.waitForFunction(() => ['start', 'attract', 'running', 'failed'].includes(window.__exp.play.phase)); if (await page.evaluate(() => window.__exp.play.phase) === 'failed') throw new Error(`failed: ${await page.evaluate(() => String(window.__exp.play.error || ''))} ${errors.join(' ')}`); await page.waitForTimeout(1500); const shown = await page.evaluate(() => window.__load.phases.find(([, p]) => /^(start|running|failed)/.test(p))?.[0] ?? performance.now());
    // (the start screen is there, but a page that stands still cannot be played: it counts from the end of the last stop that began within half a second of it)
    const start = await page.evaluate((shown) => window.__load.long.filter(([at, d]) => at < shown + 500 && at + d > shown && d > 100).reduce((a, [at, d]) => Math.max(a, at + d), shown), shown);
    const phases = await page.evaluate(() => window.__load.phases); const offset = await clockOf(page, cdp, seen, zero); void origin;
    const list = [...seen.entries()].filter(([id]) => !known.has(id)).map(([, r]) => ({ ...r, start: r.start + offset - click, end: r.end === null ? null : r.end + offset - click })), at = start - click, before = list.filter((r) => !r.kept && r.end !== null && r.end <= at + 5); // (what the browser's own store gave is no way to the server)
    let still = -1; while (still !== seen.size) { still = seen.size; await page.waitForTimeout(1500); } const last = [...seen.entries()].filter(([id]) => !known.has(id)).reduce((a, [, r]) => a + r.bytes, 0);
    const row = chain(before.filter((r) => r.end > 0), at), files = before.sort((a, b) => b.bytes - a.bytes), told = await tell(page, click, start);
    return { game, start: Math.round(at), shown: Math.round(shown - click), hud: Math.round((phases.find(([, p]) => /hud/.test(p))?.[0] ?? start) - click), lastByte: Math.round(Math.max(0, ...before.map((r) => r.end))), bytes: before.reduce((a, r) => a + r.bytes, 0), requests: before.filter((r) => !r.kept).length, after: last - before.reduce((a, r) => a + r.bytes, 0), row: row.map((r) => `${Math.round(r.start)}-${Math.round(r.end)} ${short(r.url)} ${Math.round(r.bytes / 1024)}k`), heavy: files.slice(0, 12).map((r) => `${Math.round(r.bytes / 1024)}k ${Math.round(r.start)}-${Math.round(r.end)} ${short(r.url)}`), list: before.sort((a, b) => a.start - b.start).map((r) => [new URL(r.url).pathname + new URL(r.url).search, Math.round(r.start), Math.round(r.end), r.bytes, r.kept ? 1 : 0]), told, phase: await page.evaluate(() => window.__exp.play.phase), errors };
    })()]);
  } finally { await browser.close(); way.stop(); }
}
const short = (url) => new URL(url).pathname.replace(/^\//, '').replace('assets/play/', 'a/').replace('play/2027', 'p/2027').replace('assets/studio-motion/', 'motion/');
// the network's clock against the page's: the page's own entry of a request it knows
async function clockOf(page, cdp, seen) { const entry = await page.evaluate(() => { const one = performance.getEntriesByType('resource').find((r) => /three\.core\.js/.test(r.name)); return [one.name, one.requestStart || one.fetchStart]; }), one = [...seen.values()].find((r) => r.url === entry[0]); return entry[1] - one.start; }
const tell = (page, from, to) => page.evaluate(([from, to]) => { const t = window.__load, long = t.long.filter(([at]) => at >= from && at < to); return { shaders: t.shaders, glWait: Math.round(t.wait), upload: Math.round(t.upload), pictures: t.pictures, long: Math.round(long.reduce((a, [, d]) => a + d, 0)), longest: Math.round(Math.max(0, ...long.map(([, d]) => d))) }; }, [from, to]);
if (require.main === module) (async () => {
  const args = process.argv.slice(2), take = (name, or) => { const at = args.indexOf(name); return at >= 0 ? Number(args.splice(at, 2)[1]) : or; }, stood = take('--stood', 0), best = take('--best', 1), [where = 'live', name = '25', which = 'all', out = null] = args, line = LINES[name];
  const site = where === 'live' ? { base: 'https://www.kefanwu.com', stop() {} } : await serve(path.resolve(where)), all = ['steering', 'brakeSim', 'pool', 'weld', 'carbonSeat', 'telecaster', 'education', 'scanner', 'lineFollower', 'vineRobot', 'materialTest', 'javelin', 'jacket', 'drive', 'aura', 'seat', 'ftc'], games = which === 'games' ? all : which === 'all' ? ['hall', ...all] : which.split(','), rows = [];
  for (const game of games) {
    let one = null; for (let k = 0, tries = 0; k < best && tries < best + 2; tries++) { let now; try { now = await measure({ base: site.base, line, game, stood }); k++; } catch (error) { now = { game, broken: String(error).slice(0, 300) }; } if (!one || one.broken || (!now.broken && (now.start ?? now.ready) < (one.start ?? one.ready))) one = now; } rows.push(one);
    console.log(`${game.padEnd(13)} ${one.broken || `${String(one.start ?? one.ready).padStart(6)} ms${one.shown < one.start - 5 ? ` (seen ${one.shown})` : ''}  hud ${String(one.hud ?? '').padStart(5)}  last byte ${String(one.lastByte ?? '').padStart(6)}  ${(one.bytes / 1e6).toFixed(2)} MB in ${one.requests}  row ${one.row.length}  shaders ${one.told.shaders} (${one.told.glWait} ms)  upload ${one.told.upload}  long ${one.told.long} (${one.told.longest})${one.errors.length ? `  ERRORS ${one.errors.join(' | ')}` : ''}`}`);
    if (out) fs.writeFileSync(out, JSON.stringify({ where, line: name, stood, at: new Date().toISOString(), rows }, null, 1));
  }
  const most = stood ? 1500 : { 25: 3000, 10: 5000 }[name] ?? Infinity, over = rows.filter((one) => one.game !== 'hall').flatMap((one) => (one.broken ? [`${one.game}: did not open`] : [one.start > most && `${one.game}: ${one.start} ms, not ${most}`, one.row.length > 4 && `${one.game}: a row of ${one.row.length} requests`, one.told.glWait > 700 && `${one.game}: stood still ${one.told.glWait} ms for shaders`])).filter(Boolean);
  console.log(over.length ? `OVER THE LIMITS\n${over.join('\n')}` : 'All within the limits.'); site.stop(); process.exit(over.length ? 1 : 0);
})();
module.exports = { serve, lineOf };
