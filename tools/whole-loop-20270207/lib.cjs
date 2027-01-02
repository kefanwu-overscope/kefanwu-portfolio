'use strict';
// The site's files (../render/site) on a local address, with this folder's pages for the passes, and a Chrome.
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = __dirname, SITE = path.join(ROOT, '../render/site'), TMP = path.join(ROOT, 'tmp');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
function serve(port = 0) {
  const server = http.createServer((q, r) => {
    const url = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (url.startsWith('/__save/')) { const c = []; q.on('data', (d) => c.push(d)).on('end', () => { fs[q.url.endsWith('?more') ? 'appendFileSync' : 'writeFileSync'](path.join(ROOT, url.slice(8)), Buffer.concat(c)); r.end('ok'); }); return; }
    const file = url.startsWith('/__pkg/') ? path.join(ROOT, url.endsWith('photo.json') ? '../render/pkg/steering/photo.json' : 'pkg/steered/' + url.slice(7)) : url.startsWith('/__loop/') ? path.join(ROOT, url.slice(8)) : path.join(SITE, url);
    fs.readFile(file, (e, d) => { if (e) { r.writeHead(404); return r.end('no'); } r.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(d); });
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok({ origin: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections?.(); server.close(); } })));
}
async function chrome(options = {}) {
  process.env.TEMP = process.env.TMP = TMP; const { chromium } = require(process.env.PLAYWRIGHT_MODULE);
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--hide-scrollbars'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, ...options }), trouble = [];
  page.on('pageerror', (e) => trouble.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') trouble.push(m.text()); });
  return { browser, page, trouble };
}
module.exports = { serve, chrome, ROOT, SITE, TMP };
