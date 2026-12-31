// One headless Chrome on the hall's bench page, with a small server of its own: this checkout, and /pictures/ for the approved pictures.
// Needs PLAYWRIGHT_MODULE; TMP and TEMP decide where Chrome keeps its profile. HALL_OUT: a folder with other files of the hall, as make.mjs writes them there. Used by hall-shoot.cjs, hall-measure.cjs and hall-browser.cjs.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { chromium } = require(process.env.PLAYWRIGHT_MODULE);
const ROOT = path.resolve(__dirname, '../../../..'), PICTURES = process.env.HALL_PICTURES || path.join(ROOT, '../pictures'), FILES = '/assets/play/20270204/hall/', TRIAL = process.env.HALL_OUT, PAGE = '/tools/studio-play-20270119/hall/web/hall-lab.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

function serve() {
  const log = [], server = http.createServer((request, response) => {
    const url = decodeURIComponent(new URL(request.url, 'http://x').pathname), [folder, rest] = url.startsWith('/pictures/') ? [PICTURES, url.slice(10)] : TRIAL && url.startsWith(FILES) ? [TRIAL, url.slice(FILES.length)] : [ROOT, url], from = path.join(folder, rest), inside = path.resolve(from).startsWith(path.resolve(folder));
    fs.readFile(from, (error, data) => { if (error || !inside) { response.writeHead(404).end(); return; } log.push([url, data.length]); response.writeHead(200, { 'content-type': TYPES[path.extname(from)] || 'application/octet-stream', 'cache-control': 'no-store', 'content-length': data.length }).end(data); });
  });
  return new Promise((done) => { server.listen(0, '127.0.0.1', () => done({ server, log, at: `http://127.0.0.1:${server.address().port}` })); });
}

async function bench({ args = [] } = {}) {
  const { server, log, at } = await serve(), browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', ...args] });
  return {
    browser, log, at,
    async open(query = '', { width = 1440, height = 900, ratio = 1, phone = false, slow = 0, wait = true } = {}) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: ratio, isMobile: phone, hasTouch: phone }), page = await context.newPage(); page.errors = [];
      page.on('pageerror', (e) => page.errors.push(String(e.stack || e))); page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) page.errors.push(`${m.type()}: ${m.text()}`); }); page.on('requestfailed', (r) => r.failure()?.errorText !== 'net::ERR_ABORTED' && page.errors.push(`failed: ${r.url()}`));
      if (slow) { const client = await context.newCDPSession(page); await client.send('Emulation.setCPUThrottlingRate', { rate: slow }); page.client = client; }
      await page.goto(`${at}${PAGE}${query}`); if (wait) { await page.waitForFunction(() => document.documentElement.dataset.ready === 'yes', null, { timeout: 60000 }); } return page;
    },
    async close() { await browser.close(); server.close(); },
  };
}
module.exports = { bench, serve, ROOT, PAGE };
