'use strict';
// The two sample beats of the strip, the spool and the three bodies (project-model-tour-vineRobot-spool-20261223.js) in the real page: this folder's
// site on a local port, as tools/model-tour/vine-sample/serve.cjs does it, with this data module in the live one's place. No file is touched.
// The robot's package is the one tools/vine-robot-20261223/current.json names, or the only one in its folder.
// VINE_OVER=<folder>: a file that is there is served instead of this folder's own (the robot's look from another branch, before the two are joined).
//   node tools/model-tour/vine-spool/serve.cjs [port, default 4660]
const fs = require('fs'), http = require('http'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), LIVE = '/project-model-tour-vineRobot-20261223.js', STYLE = '/project-model-tour-20261221.css', NEW = 'project-model-tour-vineRobot-spool-20261223.js';
const PACKAGE = 'vine-robot-20261223';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };

const OVER = process.env.VINE_OVER, own = (name) => { const over = OVER && path.join(OVER, name); return over && fs.existsSync(over) ? over : path.join(ROOT, name); };
function index() {
  const list = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/studio-motion/index.json'), 'utf8')), named = own(`tools/${PACKAGE}/current.json`);
  if (fs.existsSync(named)) { list.projects.vineRobot = JSON.parse(fs.readFileSync(named, 'utf8')); return JSON.stringify(list); }
  const folder = path.join(ROOT, 'assets/studio-motion', PACKAGE), file = fs.readdirSync(folder).find((name) => /^manifest\.[0-9a-f]{16}\.json$/.test(name));
  list.projects.vineRobot = { manifest: `${PACKAGE}/${file}`, sha256: require('crypto').createHash('sha256').update(fs.readFileSync(path.join(folder, file))).digest('hex') };
  return JSON.stringify(list);
}
const tour = async () => (await import(`${require('url').pathToFileURL(path.join(ROOT, NEW))}?${fs.statSync(path.join(ROOT, NEW)).mtimeMs}`)).TOUR;
async function style() {
  const source = fs.readFileSync(path.join(ROOT, STYLE), 'utf8'), steps = (await tour()).beats.length;
  if (!source.includes('data-tour-steps="14"')) throw new Error(`${STYLE}: the caption rule of the tour's steps is not there as expected.`);
  return source.replaceAll('data-tour-steps="14"', `data-tour-steps="${steps}"`);
}
async function page() {
  const TOUR = await tour();
  const chapters = TOUR.chapters.map(({ label, from }, k) => [label, (TOUR.chapters[k + 1]?.from ?? TOUR.beats.length) - from]);
  const source = fs.readFileSync(path.join(ROOT, 'case-study.js'), 'utf8'), line = /vineRobot: \{ id: '[^']+', module: '\d+', steps: \d+, chapters: \[\[.*?\]\],/;
  if (!line.test(source)) throw new Error('case-study.js: the vine robot is not in TOUR_PROJECTS as expected.');
  return source.replace(line, `vineRobot: { id: '${TOUR.id}', module: '20261223', steps: ${TOUR.beats.length}, chapters: ${JSON.stringify(chapters)},`);
}
exports.serve = (port = 0) => {
  const server = http.createServer(async (request, response) => {
    const send = (type, body) => { response.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }); response.end(body); };
    try {
      const at = decodeURIComponent(new URL(request.url, 'http://x').pathname);
      if (at === LIVE) return send(TYPES['.js'], fs.readFileSync(path.join(ROOT, NEW)));
      if (at === '/assets/studio-motion/index.json') return send(TYPES['.json'], index());
      if (at === '/case-study.js') return send(TYPES['.js'], await page());
      if (at === '/project-case-3d.js') return send(TYPES['.js'], fs.readFileSync(path.join(ROOT, 'project-case-3d.js'), 'utf8').replace(/\n +vineRobot: 'assets\/studio-motion\/vine-robot-[^\n]+/, ''));
      if (at === STYLE) return send(TYPES['.css'], await style());
      const file = own(at.endsWith('/') ? `${at}index.html` : at);
      if (!(file.startsWith(ROOT + path.sep) || (OVER && file.startsWith(path.resolve(OVER) + path.sep))) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404); return response.end(); }
      response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
      return fs.createReadStream(file).pipe(response);
    } catch (error) { console.error(error); response.writeHead(500); return response.end(String(error)); }
  });
  return new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', () => resolve({ base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((done) => { server.closeAllConnections?.(); server.close(done); }) })); });
};
if (require.main === module) exports.serve(Number(process.argv[2] || 4660)).then(({ base }) => console.log(`${base}/case-study.html?project=vineRobot`));
