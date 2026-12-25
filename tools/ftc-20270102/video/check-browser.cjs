/* Run with Playwright on NODE_PATH. Optional FTC_BUSY_FILE gates Chrome launch.
   Serves only this checkout on loopback; writes reports beside this script. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '../../..');
const output = process.env.FTC_REPORT || __dirname;
fs.mkdirSync(output, { recursive: true });
const report = { checks: [], pageErrors: [] };
const check = (name, value) => { assert.ok(value, name); report.checks.push(name); };
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const file = path.resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404).end(); return;
  }
  const size = fs.statSync(file).size;
  const headers = { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Accept-Ranges': 'bytes' };
  const range = /bytes=(\d+)-(\d*)/.exec(req.headers.range || '');
  if (range) {
    const start = +range[1], end = Math.min(range[2] ? +range[2] : size - 1, size - 1);
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
    fs.createReadStream(file, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { ...headers, 'Content-Length': size });
    fs.createReadStream(file).pipe(res);
  }
});
let browser;
const videoSelector = '.ftc-practice video';
const buttonSelector = '.ftc-practice-toggle';

(async () => {
  if (process.env.FTC_BUSY_FILE && fs.existsSync(process.env.FTC_BUSY_FILE)) {
    throw new Error('Performance run active; Chrome deferred.');
  }
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const url = `http://127.0.0.1:${server.address().port}/case-study.html?project=ftc`;

  async function pageFor(options = {}, mode = '') {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, ...options });
    const page = await context.newPage();
    const requests = [];
    page.on('request', req => { if (req.url().includes('/assets/ftc-practice-20270102/')) requests.push(path.basename(new URL(req.url()).pathname)); });
    page.on('pageerror', error => report.pageErrors.push(error.message));
    await page.addInitScript(mode => {
      window.__practicePlays = 0;
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        if (this.id === 'ftc-practice-video') {
          window.__practicePlays++;
          if (mode === 'block' && window.__practicePlays === 1) {
            return Promise.reject(new DOMException('Autoplay blocked for test', 'NotAllowedError'));
          }
        }
        return play.call(this);
      };
      if (mode === 'saveData') {
        Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true, addEventListener() {} } });
      }
    }, mode);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector(videoSelector, { state: 'attached' });
    return { page, context, requests };
  }
  const state = page => page.locator(videoSelector).evaluate(v => ({ src: v.currentSrc || v.getAttribute('src'),
    poster: v.getAttribute('poster'), paused: v.paused, muted: v.muted, loop: v.loop,
    width: v.getBoundingClientRect().width, height: v.getBoundingClientRect().height,
    figureHeight: v.closest('figure').getBoundingClientRect().height, calls: window.__practicePlays,
    duration: v.duration, time: v.currentTime, ended: v.ended }));
  async function position(page, fraction) {
    await page.locator(videoSelector).evaluate((v, fraction) => {
      const r = v.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + r.top - innerHeight + r.height * fraction, behavior: 'instant' });
    }, fraction);
    await page.waitForTimeout(200);
  }
  async function near(page) {
    await page.locator(videoSelector).evaluate(v => {
      const r = v.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + r.top - innerHeight - 200, behavior: 'instant' });
    });
    await page.waitForTimeout(200);
  }
  async function playing(page) { await page.waitForFunction(() => { const v = document.querySelector('.ftc-practice video'); return v && !v.paused && v.currentTime > 0; }); }

  const standard = await pageFor();
  const { page } = standard;
  const initial = await state(page);
  check('no practice media requested while far below the viewport', standard.requests.length === 0 && !initial.src && !initial.poster);
  check('16:9 media space reserved before loading', Math.abs(initial.width / initial.height - 16 / 9) < .01);
  await near(page);
  await page.waitForFunction(() => document.querySelector('.ftc-practice video').readyState >= 2);
  const nearby = await state(page);
  check('nearby loads poster and media without playing', !!nearby.src && !!nearby.poster && nearby.paused && nearby.calls === 0);
  check('loading media does not change figure height', Math.abs(initial.figureHeight - nearby.figureHeight) < 1);
  await position(page, .25);
  check('quarter-visible video stays paused', (await state(page)).paused);
  await position(page, .6);
  await playing(page);
  check('half-visible starts muted once without looping', (await state(page)).muted && !(await state(page)).loop && (await state(page)).calls === 1);
  await page.locator('.ftc-practice').scrollIntoViewIfNeeded();
  await page.locator(buttonSelector).focus();
  await page.keyboard.press('Enter');
  check('keyboard Enter pauses', (await state(page)).paused);
  await page.keyboard.press('Space');
  await playing(page);
  check('keyboard Space plays', !(await state(page)).paused);
  await position(page, .25);
  check('leaving half visibility pauses playback', (await state(page)).paused);
  const calls = (await state(page)).calls;
  await position(page, .7);
  check('returning into view does not autoplay a second time', (await state(page)).paused && (await state(page)).calls === calls);
  await page.locator(buttonSelector).click();
  await playing(page);
  await page.locator(videoSelector).evaluate(v => { v.currentTime = v.duration - .15; });
  await page.waitForFunction(() => document.querySelector('.ftc-practice video').ended);
  check('one complete run stops with Replay', (await state(page)).ended && /Replay/.test(await page.locator(buttonSelector).innerText()));
  await page.locator(buttonSelector).click();
  await playing(page);
  check('explicit Replay starts again from the beginning', (await state(page)).time < 2);
  await page.locator(buttonSelector).click();
  await page.locator('.ftc-practice').screenshot({ path: path.join(output, 'desktop.png') });
  check('verified caption is exact', await page.locator('#ftc-practice-caption').innerText() === 'Autonomous run: six cones in about 25 seconds.');
  report.standard = { initial, nearby, final: await state(page), requestedAssets: [...new Set(standard.requests)] };
  await standard.context.close();

  for (const mode of ['reducedMotion', 'saveData']) {
    const entry = await pageFor(mode === 'reducedMotion' ? { reducedMotion: 'reduce' } : {}, mode);
    await position(entry.page, .8);
    await entry.page.waitForTimeout(350);
    const s = await state(entry.page);
    check(`${mode}: poster only, no video request or play control`, !!s.poster && !s.src && s.calls === 0 &&
      !entry.requests.some(file => /\.(mp4|webm)$/.test(file)) && !(await entry.page.locator(buttonSelector).isVisible()));
    report[mode] = { requestedAssets: [...new Set(entry.requests)], state: s };
    await entry.context.close();
  }

  const blocked = await pageFor({}, 'block');
  await position(blocked.page, .8);
  await blocked.page.waitForFunction(() => document.querySelector('.ftc-practice-status').textContent === 'Press play to watch.');
  check('autoplay rejection leaves visible manual control', (await state(blocked.page)).paused && await blocked.page.locator(buttonSelector).isVisible());
  await blocked.page.locator(buttonSelector).focus();
  await blocked.page.keyboard.press('Enter');
  await playing(blocked.page);
  check('manual keyboard play recovers from autoplay rejection', !(await state(blocked.page)).paused);
  await blocked.context.close();

  const mobile = await pageFor({ viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 1 });
  await position(mobile.page, .8);
  await playing(mobile.page);
  await mobile.page.locator(buttonSelector).click();
  await mobile.page.locator('.ftc-practice').screenshot({ path: path.join(output, 'mobile.png') });
  const buttonBox = await mobile.page.locator(buttonSelector).boundingBox();
  check('mobile keeps 16:9 video and a 44px control target', Math.abs((await state(mobile.page)).width / (await state(mobile.page)).height - 16 / 9) < .01 && buttonBox.height >= 44);
  check('mobile page has no horizontal overflow', await mobile.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mobile.context.close();
  report.passed = true;
})().catch(error => { report.passed = false; report.error = error.stack; process.exitCode = 1; })
.finally(async () => {
  if (browser) await browser.close();
  server.close();
  fs.writeFileSync(path.join(output, 'browser-checks.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
});
