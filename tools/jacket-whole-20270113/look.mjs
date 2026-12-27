// Draws the package as it is now, large, on white, with the page's own inspector, to look at it (nothing here is published):
//   PLAYWRIGHT_MODULE=... CLOTH=DIR node tools/jacket-whole-20270113/look.mjs OUT name=x,y,z[,width] ...   (x, y, z: towards the viewer) [--only regex] [--hide regex]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { wholeParts } from './parts.mjs';
import { outward } from './build.mjs';
import { moduleParts } from '../jacket-model-20261223/parts.mjs';
import { makePackage, UNITS_PER_MM } from '../jacket-model-20261223/package.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), [OUT, ...rest] = process.argv.slice(2), views = rest.filter((v) => /^[\w-]+=/.test(v)), option = (n) => { const i = rest.indexOf(n); return i < 0 ? null : new RegExp(rest[i + 1]); };
const only = option('--only'), hide = option('--hide'), parts = [...moduleParts(), ...outward(wholeParts())].filter((p) => (!only || only.test(p.name)) && (!hide || !hide.test(p.name))), packages = new Map();
fs.mkdirSync(OUT, { recursive: true });
for (const v of views) { const [name, list] = v.split('='), [x, y, z, w] = list.split(',').map(Number); packages.set(name, makePackage({ parts, still: true, camera: [x, y, z], frameWidth: w || 1, source: { unitsPerMm: UNITS_PER_MM }, limitations: [] })); }
const page = `<!doctype html><style>body{margin:0;background:#fff}canvas{display:block;width:1500px;height:1200px}</style><canvas></canvas><script type="importmap">{"imports":{"three":"/vendor/three/0.185.0/build/three.module.js","three/addons/":"/vendor/three/0.185.0/examples/jsm/"}}</script>
<script type="module">import { createStudioInspector } from '/studio-inspector.js'; const canvas = document.querySelector('canvas'); let i = null;
window.show = async (url) => { i?.dispose(); i = createStudioInspector({ canvas, manifestUrl: () => url, transparentBackground: false, backgroundColor: 0xffffff, quality: 'high' }); const l = await i.selectProject('jacket'); await l.whenMotionReady; i.reset({ camera: true }); i.setProgress(0); await new Promise((r) => setTimeout(r, 700)); }; window.ready = true;</script>`;
const server = http.createServer((q, r) => { try { const n = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (n === '/') return void r.setHeader('content-type', 'text/html').end(page); const m = n.match(/^\/__model\/([\w-]+)\/([\w.-]+)$/); r.setHeader('content-type', { js: 'text/javascript', json: 'application/json' }[n.split('.').pop()] || 'application/octet-stream'); r.end(m ? packages.get(m[1]).files.find((f) => f.name === m[2]).bytes : fs.readFileSync(path.join(ROOT, n))); } catch { r.statusCode = 404; r.end(); } });
await new Promise((d) => server.listen(0, '127.0.0.1', d));
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE), browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
try { const tab = await browser.newPage({ viewport: { width: 1500, height: 1200 } }); tab.on('pageerror', (e) => console.log(e.message)); tab.on('console', (m) => m.type() === 'error' && console.log(m.text())); await tab.goto(`http://127.0.0.1:${server.address().port}/`); await tab.waitForFunction('window.ready');
  for (const [name, p] of packages) { await tab.evaluate((u) => window.show(u), `/__model/${name}/${p.manifestName}`); await tab.screenshot({ path: path.join(OUT, `${name}.png`) }); } } finally { await browser.close(); server.close(); }
