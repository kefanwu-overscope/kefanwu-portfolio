// Drive render.html in headless Chrome and write the frames it hands back (card-motion-20261203).
// The site root must be served over HTTP (any static server; the frames were made with a local one).
//   node tools/card-motion-20261203/render.cjs <site base url> <out dir> <key> [sizes=sd] [covers=480,960] [lossless=1] [from=0] [to=n-1]
// Playwright with Chrome: set PLAYWRIGHT_MODULE to its folder if it is not resolvable as "playwright".
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const [base, outDir, key, ...kv] = process.argv.slice(2);
const params = new URLSearchParams(kv.join('&'));
params.set('plan', `/tools/card-motion-20261203/plans/${key}.json`);
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('requestfailed', (r) => errors.push('requestfailed ' + r.url() + ' ' + (r.failure() && r.failure().errorText)));
  page.on('response', (r) => { if (r.status() >= 400) errors.push('http ' + r.status() + ' ' + r.url()); });
  fs.mkdirSync(outDir, { recursive: true });
  await page.exposeFunction('__save', (name, data) => {
    const file = path.join(outDir, name); fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(data, 'base64'));
  });
  await page.goto(`${base}/tools/card-motion-20261203/render.html?${params}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  const t = Date.now();
  const result = await page.evaluate(() => window.__run()).catch((e) => { console.error(errors.join(' | ')); throw e; });
  result.wallMs = Date.now() - t; result.errors = errors; result.chrome = browser.version();
  fs.writeFileSync(path.join(outDir, 'render-report.json'), JSON.stringify(result, null, 1));
  const ft = [...result.frameMs].sort((a, b) => a - b);
  console.log(JSON.stringify({ key: result.key, frames: result.to - result.from + 1, loadMs: Math.round(result.loadMs), totalMs: Math.round(result.totalMs), medianFrameMs: ft[ft.length >> 1], renderer: result.renderer, errors: errors.length }));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
