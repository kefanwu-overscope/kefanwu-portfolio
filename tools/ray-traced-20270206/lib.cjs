'use strict';
// The site's own files on a local address, a folder to save into, and Chrome with the real graphics card.
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = __dirname, SITE = process.env.RAY_SITE || path.join(ROOT, 'site'), TMP = path.join(ROOT, 'tmp');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.gz': 'application/octet-stream', '.woff2': 'font/woff2' };
// One line of the inspector is added on the way out: the frame just drawn is kept where the exporter can read it. Nothing else of the site is touched.
const HOOK = ['renderer.render(scene, camera);\n', "renderer.render(scene, camera);\n        globalThis.__rayFrame = { renderer, scene, camera, canvas, nodes: resource?.nodes || [], manifest: resource?.manifest };\n"];
function serve(save) {
  const server = http.createServer((request, response) => {
    const url = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    if (url.startsWith('/__save/')) {
      const to = path.join(save, url.slice(8)), chunks = []; fs.mkdirSync(path.dirname(to), { recursive: true });
      request.on('data', (c) => chunks.push(c)).on('end', () => { fs.writeFileSync(to, Buffer.concat(chunks)); response.end('ok'); }); return;
    }
    const file = url.startsWith('/__ray/') ? path.join(ROOT, 'page', url.slice(7)) : url.startsWith('/__home/') ? path.join(SITE, 'tools/home-models-20261224', url.slice(8))
      : url.startsWith('/__out/') ? path.join(ROOT, 'out', url.slice(7)) : path.join(SITE, url === '/' ? 'index.html' : url);
    fs.readFile(file, (error, data) => {
      if (error) { response.writeHead(404); response.end('no'); return; }
      if (path.basename(file) === 'studio-inspector.js') {
        const text = data.toString('utf8').replace(/\r\n/g, '\n'); if (!text.includes(HOOK[0])) { response.writeHead(500); response.end('hook'); return; }
        data = Buffer.from(text.replace(HOOK[0], () => HOOK[1]));
      }
      response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); response.end(data);
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ origin: `http://127.0.0.1:${server.address().port}`, close: () => server.close() })));
}
async function chrome(options = {}) {
  process.env.TEMP = process.env.TMP = TMP;
  const { chromium } = require(process.env.PLAYWRIGHT_MODULE);
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1400 }, deviceScaleFactor: 1, ...options }), trouble = [];
  page.on('pageerror', (e) => trouble.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') trouble.push(m.text()); });
  return { browser, page, trouble };
}
module.exports = { serve, chrome, ROOT, SITE, TMP };
