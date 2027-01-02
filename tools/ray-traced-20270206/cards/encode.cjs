'use strict';
// Transparent PNGs on white through Chrome's own WebP encoder at the site's quality (tools/home-models-20261224/page/stage.js: .87 up to 1280 px, .94 above).
// node encode.cjs [key ...]   -> <key>/assets/editorial/... and <key>/assets/exploded/.../sd/<key>/NNN.webp
const fs = require('fs'), path = require('path'), http = require('http'), { chrome, ROOT } = require('../lib.cjs');
const LABEL = process.env.LABEL || 'home-traced-20270206', SETS = { steering: ['steering', 121], brakeSim: ['brake', 150], scanner: ['scanner', 150],
  // home-traced-20270207 (tools/ray-traced-20270207): LABEL=home-traced-20270207. A third name: the folder of the frames.
  jacket: ['jacket', 150, 'tmp/held'], ftc: ['ftc', 150, 'tmp/held'], pool: ['pool', 150], lineFollower: ['lineFollower', 150], education: ['education', 150] };
(async () => {
  const server = http.createServer((q, r) => { if (q.url === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<body>'); } fs.readFile(path.join(ROOT, decodeURIComponent(q.url)), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': 'image/png' }); r.end(d); }); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); const { browser, page } = await chrome(); await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const one = async (url, w, h, q, file) => { const s = await page.evaluate(async ([url, w, h, q]) => {
    const i = new Image(); i.src = url; await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { alpha: false }); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, w, h);
    const b = new Uint8Array(await (await new Promise((r) => c.toBlob(r, 'image/webp', q))).arrayBuffer()); let s = ''; for (let k = 0; k < b.length; k += 8192) s += String.fromCharCode(...b.subarray(k, k + 8192)); return btoa(s);
  }, [url, w, h, q]); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(s, 'base64')); };
  for (const key of process.argv.length > 2 ? process.argv.slice(2) : ['steering', 'brakeSim', 'scanner']) {
    const [folder, n, frames = 'frames'] = SETS[key], out = path.join(__dirname, key);
    for (const w of [480, 960, 1200, 1800]) await one(`/${folder}/cover.png`, w, w * 2 / 3, w > 1280 ? .94 : .87, `${out}/assets/editorial/${LABEL}/${key}-wide-${w}.webp`);
    for (let i = 0; i < n; i += 15) await Promise.all(Array.from({ length: Math.min(15, n - i) }, (_, k) => one(`/${folder}/${frames}/f${String(i + k).padStart(4, '0')}.png`, 640, 427, .87, `${out}/assets/exploded/${LABEL}/sd/${key}/${String(i + k).padStart(3, '0')}.webp`)));
  }
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
