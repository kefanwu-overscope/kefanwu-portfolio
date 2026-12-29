'use strict';
// The Mk.7 seat's bent and welded sheet alone, on white, from the package's own view: the picture that can stand where the old render on black does
// (assets/editorial/seat-wide.webp, the same sheet from about the same side).
//   node tools/seat-mk7-20261224/sheet.cjs <out dir> [width, default 2400]
// The page's own viewer (tools/white-studio/export.html) draws it at frame 0; it is handed the package without its other parts; nothing else is
// changed. The site's picture is the middle 1800 x 1200 of that (Pillow, WebP quality 90). Needs PLAYWRIGHT_MODULE and Chrome.
const fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const ROOT = path.resolve(__dirname, '../..'), [OUT, WIDTHS = '2400'] = process.argv.slice(2), KEY = 'seat';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp' };
const FOLDER = 'assets/studio-motion/seat-mk7-20270118', manifest = `/${FOLDER}/${fs.readdirSync(path.join(ROOT, FOLDER)).find((f) => f.startsWith('manifest.'))}`;
const SHOWN = ['Seat sheet', 'Seat cut edges', 'Hip bead, left', 'Hip bead, right'];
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
  if (at === manifest) { const model = JSON.parse(fs.readFileSync(file)); model.nodes = model.nodes.filter(({ name }) => SHOWN.includes(name)); response.writeHead(200, { 'content-type': TYPES['.json'] }); return response.end(JSON.stringify(model)); }
  response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  return response.end(fs.readFileSync(file));
});
(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1900, height: 1300 }, deviceScaleFactor: 1 });
    page.on('pageerror', (error) => console.log(String(error)));
    await page.goto(`http://127.0.0.1:${server.address().port}/__qa/export.html?only=${KEY}&covers=${WIDTHS}&source=${manifest}`);
    await page.click('#start');
    await Promise.race([finished, new Promise((unused, reject) => setTimeout(() => reject(new Error('No picture after a minute')), 60000))]);
    fs.mkdirSync(OUT, { recursive: true });
    for (const width of wanted) fs.writeFileSync(path.join(OUT, `seat-sheet-${width}.webp`), got.get(width));
    console.log(JSON.stringify(Object.fromEntries([...got].map(([width, data]) => [width, data.length]))));
  } finally { await browser.close(); server.close(); server.closeAllConnections?.(); }
})().catch((error) => { console.error(error); process.exitCode = 1; server.close(); });
