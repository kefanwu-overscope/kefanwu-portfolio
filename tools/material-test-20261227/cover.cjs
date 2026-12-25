'use strict';
// The material tests' covers, rendered by the page's own viewer (tools/white-studio/export.html) at frame 0 on white:
//   node tools/material-test-20261227/cover.cjs <out dir> [widths, default 480,960,1200,1800]
// In the framing the live view gives the model (framed=1). It takes the covers only (that tool goes on to a project's frames) and names them as
// the pages do. Needs PLAYWRIGHT_MODULE and Chrome.
const fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const ROOT = path.resolve(__dirname, '../..'), [OUT, WIDTHS = '480,960,1200,1800'] = process.argv.slice(2), KEY = 'materialTest';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp' };
const manifest = `/assets/studio-motion/${JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/studio-motion/index.json'), 'utf8')).projects[KEY].manifest}`;
const wanted = new Set(WIDTHS.split(',')), got = new Map();
let done; const finished = new Promise((resolve) => { done = resolve; });
const server = http.createServer(async (request, response) => {
  const at = decodeURIComponent(new URL(request.url, 'http://x').pathname);
  if (request.method === 'POST') {
    const chunks = []; for await (const chunk of request) chunks.push(chunk);
    const width = at.match(new RegExp(`/${KEY}/cover-(\\d+)\\.webp$`))?.[1];
    if (width) { got.set(width, Buffer.concat(chunks)); if ([...wanted].every((w) => got.has(w))) done(); }
    response.writeHead(200); return response.end('Saved');
  }
  const file = at.startsWith('/__qa/') ? path.join(ROOT, 'tools/white-studio', at.slice(6)) : path.join(ROOT, at);
  if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404); return response.end(); }
  response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  return response.end(fs.readFileSync(file));
});
(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1900, height: 1300 }, deviceScaleFactor: 1 });
    page.on('pageerror', (error) => console.log(String(error)));
    await page.goto(`http://127.0.0.1:${server.address().port}/__qa/export.html?framed=1&only=${KEY}&covers=${WIDTHS}&source=${manifest}`);
    await page.click('#start');
    await Promise.race([finished, new Promise((unused, reject) => setTimeout(() => reject(new Error('No covers after a minute')), 60000))]);
    fs.mkdirSync(OUT, { recursive: true });
    for (const width of wanted) fs.writeFileSync(path.join(OUT, `${KEY}-wide-${width}.webp`), got.get(width));
    console.log(JSON.stringify(Object.fromEntries([...got].map(([width, data]) => [width, data.length]))));
  } finally { await browser.close(); server.close(); server.closeAllConnections?.(); }
})().catch((error) => { console.error(error); process.exitCode = 1; server.close(); });
