// Bakes the clouds: node scenery-clouds.cjs <out.f32> [settings as JSON]. The rest (tone, file) is done by scenery-pack.py.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const [out, more = '{}'] = process.argv.slice(2);
const o = { w: 1024, h: 256, sub: 1, seed: 3, sun: 20, low: 1150, high: 3300, cell: 5.2, near: -0.28, far: 0.02, erode: 0.62, sigma: 0.05, soft: 1.0, lump: 2300, steps: 110, air: 42000, sink: 0,
  light: '1.02, 0.80, 0.56', sky: '0.19, 0.265, 0.40', land: '0.05, 0.05, 0.035', ...JSON.parse(more) };
const server = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(fs.readFileSync(path.join(__dirname, 'scenery-clouds.html'))); }).listen(0, '127.0.0.1', async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--use-angle=d3d11', '--disable-gpu-watchdog'] }), page = await browser.newPage(); page.on('pageerror', (e) => console.log(String(e).slice(0, 1500))); page.on('console', (m) => console.log(m.text().slice(0, 800)));
  try { await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForFunction('window.ready', null, { timeout: 60000 }); const t = Date.now(), n = 4 * await page.evaluate((x) => window.bake(x), o), parts = []; for (let k = 0; k < n; k += 6e6) parts.push(Buffer.from(await page.evaluate(([a, b]) => window.part(a, b), [k, Math.min(n, k + 6e6)]), 'base64')); fs.writeFileSync(out, Buffer.concat(parts)); fs.writeFileSync(`${out}.json`, JSON.stringify(o)); console.log('baked', o.w, o.h, (Date.now() - t) / 1000, 's'); } catch (e) { console.log(String(e).slice(0, 1500)); process.exitCode = 1; }
  await browser.close(); server.close();
});
