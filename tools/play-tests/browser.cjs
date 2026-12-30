// A bench in headless Chrome for the plays: serves this checkout, opens tools/studio-play-20270119/lab.html, and says what is wrong with
// the layout. Only one at a time on this computer. const { bench } = require('./browser.cjs'); see shell-browser.cjs for its use.
// Needs PLAYWRIGHT_MODULE. TMP and TEMP decide where Chrome keeps its throwaway profile.
const { measure, faults } = require('./layout.cjs'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };

function serve() {
  const server = http.createServer((request, response) => {
    const file = path.join(ROOT, decodeURIComponent(new URL(request.url, 'http://x').pathname));
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404).end(); return; }
    response.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(file).pipe(response);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ port: server.address().port, stop: () => new Promise((done) => { server.closeAllConnections?.(); server.close(done); }) })));
}

// Where things are, in every state of the interface (names.js, look-a.js): the large button (Start, Resume, Play again, Try again), the quiet ones, the tiles of the modes.
// The same for a skin, whose root (or its box) carries data-skin and whose buttons say what they do in the same way (data-do: start, resume, menu, mode, ...).
const SKIN = '[data-skin]', AT = { main: `:is(.begin, .pause .item.on, .end .yes, ${SKIN} [data-do="resume"], ${SKIN}:not(:has([data-do="resume"])) [data-do="start"]):visible`, start: `:is(.begin, ${SKIN} [data-do="start"]):visible`, again: `:is(.end .yes, ${SKIN} [data-do="start"]):visible`, back: '[data-do="back"]:visible', project: '[data-do="project"]:visible', pause: `:is(.tools, ${SKIN}) [data-do="pause"]:visible`, sound: '[data-do="sound"]:visible', modes: ':is([data-do="modes"], [data-do="menu"]):visible', tile: `:is(.start .tile, ${SKIN} [data-do="mode"]):visible`, offer: '[data-do="offer"]:visible' };
// runs in the page: how much of the picture the frame says is free, and whether that is enough to play in
const room = () => { const hud = document.querySelector('.play-hud'), free = window.__exp.play.spaces.reduce((a, b) => (b.width * b.height > a.width * a.height ? b : a)); return free.height < (hud.hasAttribute('data-standing') ? 80 : 118) || free.width < 230 ? [`only ${Math.round(free.width)}x${Math.round(free.height)} of the picture is free`] : []; };

async function bench() {
  const { chromium } = require(process.env.PLAYWRIGHT_MODULE), site = await serve();
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=d3d11', '--autoplay-policy=user-gesture-required'] });
  return {
    port: site.port,
    // query: 'play=pool&seed=7'. Returns a page with page.errors (console errors, failed requests), page.layout(), page.hooks(fn, arg).
    // (path: another page of the site, such as experience.html)
    async open(query = '', { width = 1440, height = 900, touch = false, scale = 1, still = false, forced = false, font = 0, path: at = 'tools/studio-play-20270119/lab.html', enter = 'off' } = {}, before = null) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: touch, isMobile: touch, reducedMotion: still ? 'reduce' : 'no-preference', forcedColors: forced ? 'active' : 'none' }), page = await context.newPage(); page.errors = [];
      // (a warning of the Windows shader compiler about rounding a constant is none of ours)
      page.on('console', (message) => { if (/Program Info Log/.test(message.text()) && !/\berror\b/i.test(message.text())) return; if (/GL_INVALID_VALUE: glGetProgramiv: Program object expected/.test(message.text())) return; /* (Chrome's own question about a shader that painted one picture and was given back within milliseconds: one line for each, nothing goes on) */ if (['error', 'warning'].includes(message.type())) page.errors.push(`${message.type()}: ${message.text().slice(0, 400)}`); });
      page.on('pageerror', (error) => page.errors.push(`page: ${error.stack?.slice(0, 500)}`)); page.on('response', (response) => { if (response.status() >= 400) page.errors.push(`${response.status()} ${response.url()}`); });
      page.setDefaultTimeout(30000); if (font) { const cdp = await context.newCDPSession(page); await cdp.send('Page.enable'); await cdp.send('Page.setFontSizes', { fontSizes: { standard: font, fixed: font } }); } // (font: the reader's own type size, 16 as usual)
      if (enter && at === 'experience.html') await page.addInitScript((how) => { try { if (localStorage.getItem('kw_snd') === null) localStorage.setItem('kw_snd', how); } catch {} }, enter); // (the arcade's entrance asks once how one comes in; enter: null for a test of that)
      await before?.(page); // (before: routes of your own)
      await page.goto(`http://127.0.0.1:${site.port}/${at}?${query}`);
      page.out = async () => { const now = () => page.evaluate(() => window.__exp?.play?.phase); await page.keyboard.press('Escape'); if (await now() === 'paused') await page.keyboard.press('Escape'); await page.phase('idle'); }; // (in a running game Escape pauses, the second one leaves)
      page.phase = (wanted) => page.waitForFunction((phase) => [].concat(phase).includes(window.__exp?.play?.phase), wanted);
      page.layout = async () => [...faults(await page.evaluate(measure)), ...await page.evaluate(room)]; // (once nothing travels any more)
      // nothing travels any more: neither the interface's own steps (while a test holds the time they are stepped here) nor a fade of the page
      // (look: version A, also one that a game made for itself; a skin says `moving`)
      page.settled = async () => { await page.waitForFunction(() => { const hud = window.__exp.play.context?.hud, look = hud?.face ?? hud?.look ?? null, still = hud ? hud.still : true, now = performance.now(), held = window.__held ??= { at: now, frames: 0 }; if (still || look?.time !== held.time) Object.assign(held, { at: now, time: look?.time }); else if (look && now - held.at > 400) look.settle(3); return still && !document.getAnimations().some((a) => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity) && !document.querySelector('.play-hud[data-guarded]'); }); };
      // the words of a screen reader: what stands large in the corner while one plays; what was said last
      page.figure = () => page.evaluate(() => { const one = document.querySelector('.rh .first'); return one?.checkVisibility() ? one.getAttribute('aria-label') : null; }); page.said = async () => { await page.waitForTimeout(120); return page.evaluate(() => document.querySelector('.play-live').textContent); };
      page.focused = () => page.evaluate(() => { const el = document.activeElement; return el.getAttribute('aria-label') || [...el.childNodes].filter((n) => !(n.nodeType === 1 && (n.matches('.key, kbd, small, .best') || n.getAttribute('aria-hidden') === 'true'))).map((n) => n.textContent.trim()).filter(Boolean).join(' ') || el.className; });
      // through the start screen: with the large button and the count, or (quick) at once
      page.playing = async (quick = true) => { await page.phase(['start', 'running', 'failed']); if (await page.evaluate(() => window.__exp.play.phase) === 'start') await page.evaluate((now) => window.__exp.play.start({ countdown: !now }), quick); await page.phase(['running', 'failed']); };
      page.hooks = (fn, value) => page.evaluate(`(${fn})(window.__exp.play, ${JSON.stringify(value ?? null)})`);
      return page;
    },
    async close() { await browser.close(); await site.stop(); },
  };
}
module.exports = { bench, AT, ROOT };
