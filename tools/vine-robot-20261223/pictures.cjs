'use strict';
// The pictures that change together with the vine robot's package (README.md, "The pictures that follow the package"):
//
//   node tools/vine-robot-20261223/pictures.cjs <what> --out <folder outside the site> [--full]
//
// what: detail   covers, the project page's frames (640 and 1280 wide) and its callout points (tools/white-studio/export.js)
//       card     the homepage card's frames: the camera held, 60 a second (tools/card-motion-20261203/render.js and its plan)
//       lines    the homepage card's line drawing, over the new cover (tools/card-lines/; needs `detail` first, for the cover)
//       layers   the project page's line drawing, step by step; also --harness <folder>, where the 2026-10-27 layer renderer is
//                (layers.html, layers.js, drafting-arrival-20261027.js: not part of the site)
//       exhibit  the 3D studio's exhibit (tools/room-exhibits/export.mjs) and a picture of it
// Without --full a draft: the first, middle and last frame, one cover, five card frames. `lines`, `layers` and `exhibit` are one picture either way.
//
// Nothing is written into the site. The renderers are the ones that made the published pictures, unchanged; they are served this tree
// with current.json's package in place of the published one. PLAYWRIGHT_MODULE, an installed Chrome; for `lines` and `layers`,
// LINES_PYTHON: a Python with numpy, scipy and Pillow.
const fs = require('fs'), http = require('http'), path = require('path'), { execFileSync } = require('child_process');
const HERE = __dirname, ROOT = path.resolve(HERE, '../..'), KEY = 'vineRobot';
const argument = (name) => { const at = process.argv.indexOf(name); return at > 0 ? process.argv[at + 1] : null; };
const [, , WHAT] = process.argv, OUT = path.resolve(argument('--out') || ''), FULL = process.argv.includes('--full'), HARNESS = argument('--harness');
const PACKAGE = JSON.parse(fs.readFileSync(path.join(HERE, 'current.json'), 'utf8')), SOURCE = `/assets/studio-motion/${PACKAGE.manifest}`;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const GPU = ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=d3d11'];

const FRAMES = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/card-motion-20261203/plans', `${KEY}.json`), 'utf8'));
const PAGES = {
  '/__pictures/plan.json': ['.json', () => JSON.stringify({ ...FRAMES, source: SOURCE, ...(FULL ? {} : { progress: [0, 37, 75, 112, 149].map((i) => FRAMES.progress[i]) }) })],
  // the exhibit as the room prepares it, from the package's own camera, under proof.html's lights and on white
  '/__pictures/exhibit.html': ['.html', () => `<!doctype html><meta charset="utf-8"><style>body{margin:0}</style><script type="importmap">{"imports":{"three":"/vendor/three/0.185.0/build/three.module.js","three/addons/":"/vendor/three/0.185.0/examples/jsm/"}}</script><script type="module">
import * as THREE from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'; import { prepareRoomExhibit } from '/experience-exhibits.js';
window.done = (async () => {
  const report = (await (await fetch('/__out/exhibit/report-${KEY}.json')).json()).projects.${KEY}, gltf = await new GLTFLoader().parseAsync(await (await fetch('/__out/exhibit/${KEY}.glb')).arrayBuffer(), '');
  prepareRoomExhibit(gltf.scene, '${KEY}');
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(1200, 800); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; document.body.append(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xffffff); scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.65;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x737373, 1)); for (const [power, ...at] of [[2.5, 4, 6, 5], [1.3, -5, 2, -3]]) { const light = new THREE.DirectionalLight(0xffffff, power); light.position.set(...at); scene.add(light); } scene.add(gltf.scene);
  const cam = report.sourceCamera, half = cam.orthoScale / 2.4, camera = new THREE.OrthographicCamera(-half, half, half / 1.5, -half / 1.5, 0.001, 1000), world = (p) => new THREE.Vector3(p[0], p[2], -p[1]).add(new THREE.Vector3(...report.sourceTranslationAfterYUp));
  camera.position.copy(world(cam.position)); camera.up.set(cam.up[0], cam.up[2], -cam.up[1]); camera.lookAt(world(cam.target)); await renderer.compileAsync(scene, camera); renderer.render(scene, camera);
  return { triangles: renderer.info.render.triangles, calls: renderer.info.render.calls };
})();</script>`],
};
// Which folder an address is read from: the site, a tool's page, the inspector the line pass imports (this tree's own), the harness.
const place = (at) => {
  for (const [from, to] of [['/__out/', OUT], ['/__qa/', path.join(ROOT, 'tools/white-studio')], ['/__lines/inspector/', ROOT], ['/__lines/', path.join(ROOT, 'tools/card-lines')], ...(HARNESS ? [['/__h/', HARNESS]] : [])]) if (at.startsWith(from)) return [to, at.slice(from.length)];
  return HARNESS && at === '/drafting-arrival-20261027.js' ? [HARNESS, at.slice(1)] : [ROOT, at.slice(1)];
};
function serve() {
  const server = http.createServer(async (request, response) => {
    try {
      const at = decodeURIComponent(new URL(request.url, 'http://x').pathname);
      if (request.method === 'POST') {
        const save = /^\/__qa\/export\/((?:[\w-]+\/)*[\w-]+\.(?:webp|json))$/.exec(at)?.[1], line = /^\/__lines\/out\/([\w-]+\/[\w.-]+\.(?:png|webp|json|rgba))$/.exec(at)?.[1];
        if (!save && !line) { response.writeHead(400); return response.end(); }
        const chunks = []; for await (const chunk of request) chunks.push(chunk);
        const file = save ? path.join(OUT, 'detail', save) : path.join(OUT, 'lines/work/render', line); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.concat(chunks)); return response.end('saved');
      }
      const page = PAGES[at];
      if (page) { response.writeHead(200, { 'content-type': TYPES[page[0]] }); return response.end(page[1]()); }
      if (at.endsWith('/assets/studio-motion/index.json')) { const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/studio-motion/index.json'), 'utf8')); index.projects[KEY] = PACKAGE; response.writeHead(200, { 'content-type': TYPES['.json'] }); return response.end(JSON.stringify(index)); }
      const [base, name] = place(at), file = path.resolve(base, name);
      if (!file.startsWith(path.resolve(base) + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404); return response.end(); }
      response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); return fs.createReadStream(file).pipe(response);
    } catch (error) { console.error(error); response.writeHead(500); return response.end(); }
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done({ base: `http://127.0.0.1:${server.address().port}`, close: () => { server.close(); server.closeAllConnections(); } })));
}
const save = (name, bytes) => { const file = path.join(OUT, name); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, bytes); };
const python = (script, ...rest) => execFileSync(process.env.LINES_PYTHON || 'python', [path.join(HERE, script), ...rest], { stdio: 'inherit' });

const JOBS = {
  async detail(page, base) {
    await page.goto(`${base}/__qa/export.html?only=${KEY}&covers=${FULL ? '480,960,1200,1800' : '960'}&source=${SOURCE}`);
    await page.click(FULL ? '#start' : '#proof');
    await page.waitForFunction(() => /^(Passed|Failed|Finished)/.test(document.querySelector('#status').textContent), null, { timeout: 0, polling: 500 });
    const status = await page.textContent('#status'); if (!status.startsWith('Passed')) throw new Error(status);
    return status;
  },
  async card(page, base) {
    await page.exposeFunction('__save', (name, data) => save(`card/${name}`, Buffer.from(data, 'base64')));
    await page.goto(`${base}/tools/card-motion-20261203/render.html?plan=/__pictures/plan.json&sizes=sd&covers=480`);
    await page.waitForFunction(() => window.__ready === true);
    const { frameMs, ...report } = await page.evaluate(() => window.__run()); save('card/render-report.json', JSON.stringify(report, null, 1)); return `${frameMs.length} frames`;
  },
  async lines(page, base) {
    save('lines/work/inspector/snapshot.json', JSON.stringify({ commit: execFileSync('git', ['-C', ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), note: "the tree's own inspector, with the package named here", ...PACKAGE }));
    await page.goto(`${base}/__lines/render.html?key=${KEY}&ss=${JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/card-lines/settings.json'), 'utf8')).supersample}`);
    const result = await page.evaluate(() => window.__lines); if (!result.ok) throw new Error(result.error);
    python('pictures.py', 'lines', OUT); return `${result.value.included} parts`;
  },
  async layers(page, base) {
    if (!HARNESS) throw new Error('--harness <folder with layers.html>');
    await page.goto(`${base}/__h/layers.html?key=${KEY}`);
    const result = await page.evaluate(() => window.__layers); if (!result.ok) throw new Error(result.error);
    const { cover, layers, ...meta } = result.value; save('layers/raw/cover-1800.png', Buffer.from(cover.split(',')[1], 'base64'));
    layers.forEach((data, i) => save(`layers/raw/layer-${i === meta.steps ? 'all' : i}.rgba`, Buffer.from(data, 'base64'))); save('layers/raw/meta.json', JSON.stringify(meta, null, 1));
    python('pictures.py', 'layers', OUT); return `${meta.steps} steps, ${meta.parts.length} parts, ${meta.loose} not named by a step`;
  },
  async exhibit(page, base) {
    execFileSync(process.execPath, [path.join(ROOT, 'tools/room-exhibits/export.mjs'), `--only=${KEY}`, `--source=${PACKAGE.manifest}`, `--out=${path.join(OUT, 'exhibit')}`], { stdio: 'inherit' });
    await page.goto(`${base}/__pictures/exhibit.html`); const report = await page.evaluate(() => window.done);
    await page.locator('canvas').screenshot({ path: path.join(OUT, 'exhibit/exhibit.png') }); return JSON.stringify(report);
  },
};

(async () => {
  if (!JOBS[WHAT] || !argument('--out')) throw new Error(`what: ${Object.keys(JOBS).join(' | ')}, and --out <folder>`);
  if (OUT === ROOT || OUT.startsWith(ROOT + path.sep) || OUT.split(path.sep).includes('.codex')) throw new Error('--out must be outside the site');
  const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core'), site = await serve(), browser = await chromium.launch({ channel: 'chrome', headless: true, args: GPU });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1400 }, deviceScaleFactor: 1 }), errors = [];
    page.on('pageerror', (error) => errors.push(String(error))); page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); }); page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(`${r.status()} ${r.url()}`); });
    const result = await JOBS[WHAT](page, site.base);
    console.log(JSON.stringify({ what: WHAT, full: FULL, package: PACKAGE.manifest, result, errors: errors.filter((text) => !/favicon|status of 404/.test(text)) }));
  } finally { await browser.close(); site.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
