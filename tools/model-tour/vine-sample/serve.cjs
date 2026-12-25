'use strict';
// The vine robot's tour (project-model-tour-vineRobot-20261223.js) in the real page: this folder's site on a local port, every file as it is.
// VINE_TRIAL=<folder>: a trial package instead (build.mjs --out <folder>), for looking at one before it is written into the tree.
//   node tools/model-tour/vine-sample/serve.cjs [port, default 4640]
//   then open http://127.0.0.1:4640/case-study.html?project=vineRobot or .../project-3d.html?project=vineRobot
const fs = require('fs'), http = require('http'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
const PACKAGE = 'vine-robot-20261223';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };

const TRIAL = process.env.VINE_TRIAL;
// (a trial package's manifest in place of the one project-case-3d.js names)
const controller = () => fs.readFileSync(path.join(ROOT, 'project-case-3d.js'), 'utf8').replace(/(\n +vineRobot: 'assets\/studio-motion\/)vine-robot-[^']+/, `$1${JSON.parse(fs.readFileSync(path.join(TRIAL, 'current.json'), 'utf8')).manifest}`);
exports.serve = (port = 0) => {
  const server = http.createServer(async (request, response) => {
    const send = (type, body) => { response.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }); response.end(body); };
    try {
      const at = decodeURIComponent(new URL(request.url, 'http://x').pathname);
      if (TRIAL && at === '/project-case-3d.js') return send(TYPES['.js'], controller());
      const trial = TRIAL && at.startsWith(`/assets/studio-motion/${PACKAGE}/`) && path.join(TRIAL, path.basename(at));
      const file = trial || path.join(ROOT, at.endsWith('/') ? `${at}index.html` : at);
      if (!(trial || file.startsWith(ROOT + path.sep)) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404); return response.end(); }
      response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
      return fs.createReadStream(file).pipe(response);
    } catch (error) { console.error(error); response.writeHead(500); return response.end(String(error)); }
  });
  return new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', () => resolve({ base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((done) => { server.closeAllConnections?.(); server.close(done); }) })); });
};
if (require.main === module) exports.serve(Number(process.argv[2] || 4640)).then(({ base }) => console.log(`${base}/case-study.html?project=vineRobot`));
