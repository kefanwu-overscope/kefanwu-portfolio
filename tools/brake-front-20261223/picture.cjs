'use strict';
// The homepage's picture of the disc ("Define & model"): the package's own disc alone, its own finishes and lights, seen from the direction of the picture before it.
//   node tools/brake-front-20261223/picture.cjs            writes assets/home-20270107/ (its files and their record); never over an existing file
//   node tools/brake-front-20261223/picture.cjs --out <folder>   a trial copy somewhere else
// Needs PLAYWRIGHT_MODULE, Chrome with a graphics card, and sharp (SHARP_MODULE).
const fs = require('fs'), http = require('http'), path = require('path'), { createHash } = require('crypto');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core'), sharp = require(process.env.SHARP_MODULE || 'sharp');
const ROOT = path.resolve(__dirname, '../..'), FOLDER = 'assets/home-20270107', out = process.argv.includes('--out') ? path.resolve(process.argv[process.argv.indexOf('--out') + 1]) : path.join(ROOT, FOLDER);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json' }, BACK = '#f5f6f7', DRAWN = [3400, 2550], KEPT = [2200, 1650], STEPS = [480, 960, 1400], QUALITY = 85;
const source = `assets/studio-motion/${JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/studio-motion/index.json'), 'utf8')).projects.brakeSim.manifest}`, manifest = JSON.parse(fs.readFileSync(path.join(ROOT, source), 'utf8'));
// (The viewer fits a frame round the whole package's movement, so the disc is drawn on a larger canvas and its middle kept.)
// (the picture's camera in the package's axes, z up; from outboard and above)
const camera = { type: 'orthographic', position: [8.2902, -8.5848, 2.6793], target: [0, 0, 1.425], up: [0.5221, 0.5937, 0.6123], orthoScale: 3.86, sensorFit: 'HORIZONTAL', fov: 40, aspect: 4 / 3 };
const alone = { ...manifest, camera, nodes: manifest.nodes.filter(({ group }) => group === 'rotor') };
const page_ = `<!doctype html><meta charset="utf-8"><style>body{margin:0}canvas{display:block;width:${DRAWN[0]}px;height:${DRAWN[1]}px}</style><script type="importmap">{"imports":{"three":"/vendor/three/0.185.0/build/three.module.js","three/addons/":"/vendor/three/0.185.0/examples/jsm/"}}</script><canvas></canvas>
<script type="module">import { createStudioInspector } from '/studio-inspector.js';
const canvas = document.querySelector('canvas'), out = document.createElement('canvas'), flat = out.getContext('2d', { alpha: false });
const inspector = createStudioInspector({ canvas, transparentBackground: false, backgroundColor: ${BACK.replace('#', '0x')}, quality: 'high', manifestUrl: () => '/${path.posix.dirname(source)}/alone.json', derivativeFrames: false });
await inspector.selectProject('brakeSim'); await inspector.whenMotionReady(); inspector.setProgress(0);
window.shot = async () => { inspector.resize(); out.width = ${DRAWN[0]}; out.height = ${DRAWN[1]}; await new Promise((resolve) => requestAnimationFrame(() => { flat.drawImage(canvas, 0, 0, out.width, out.height); resolve(); })); return [out.toDataURL('image/png'), canvas.width, canvas.height]; }; window.ready = true;</script>`;
const server = http.createServer((request, response) => {
  const at = decodeURIComponent(new URL(request.url, 'http://x').pathname);
  if (at === '/picture.html' || at.endsWith('/alone.json')) { response.writeHead(200, { 'content-type': at.endsWith('.json') ? TYPES['.json'] : TYPES['.html'] }); return response.end(at.endsWith('.json') ? JSON.stringify(alone) : page_); }
  const file = path.join(ROOT, at); if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404); return response.end(); }
  response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); return response.end(fs.readFileSync(file));
});
(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
  try {
    const page = await browser.newPage({ viewport: { width: DRAWN[0], height: DRAWN[1] }, deviceScaleFactor: 1 }), errors = [];
    page.on('pageerror', (error) => errors.push(String(error))); page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto(`http://127.0.0.1:${server.address().port}/picture.html`); await page.waitForFunction('window.ready', null, { timeout: 60000 }).catch((error) => { throw new Error(`${error.message} ${errors.join(' | ')}`); });
    const [url, width, height] = await page.evaluate('window.shot()'), png = Buffer.from(url.split(',')[1], 'base64'), variants = [];
    fs.mkdirSync(out, { recursive: true });
    for (const step of STEPS) {
      const bytes = await sharp(png).extract({ left: (DRAWN[0] - KEPT[0]) / 2, top: (DRAWN[1] - KEPT[1]) / 2, width: KEPT[0], height: KEPT[1] }).resize({ width: step, kernel: 'lanczos3' }).webp({ quality: QUALITY, effort: 6 }).toBuffer(), name = `brake-rotor-${step}.webp`, file = path.join(out, name);
      if (fs.existsSync(file) && !fs.readFileSync(file).equals(bytes)) throw new Error(`${name} exists and differs`);
      fs.writeFileSync(file, bytes); variants.push({ src: `${FOLDER}/${name}`, width: step, height: step * 3 / 4, quality: QUALITY, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
    }
    fs.writeFileSync(path.join(out, 'provenance.json'), `${JSON.stringify({ date: '2026-12-27', purpose: 'Picture for the homepage: the V3 brake rotor model for "Define & model".', files: { 'brake-rotor': { use: 'First picture of the Approach section.', method: `Render of the disc of the published brake package, alone, with its own finishes and lights (studio-inspector.js at its rest state; canvas ${width}x${height}, its middle ${KEPT.join('x')} kept), from the direction of assets/home-20261222/brake-rotor-*. Lanczos downscale, WebP. V3 is a design: this is a model, not a photograph.`, model: source, background: BACK, camera, variants } } }, null, 2)}\n`);
    console.log(width, height, variants.map(({ bytes }) => bytes).join(' '), errors.join(' | '));
  } finally { await browser.close(); server.close(); server.closeAllConnections?.(); }
})().catch((error) => { console.error(error); process.exitCode = 1; server.close(); });
