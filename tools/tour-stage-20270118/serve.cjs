// A static server over a working copy, with some of its files read from a commit instead (for a picture of what was there before),
// and a Chrome with the computer's own graphics card. Used by shots.cjs and frames.cjs.
const http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
exports.serve = (root, rev = null) => new Promise((resolve) => {
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { maxBuffer: 1 << 28 });
  const old = new Map(rev ? git('diff', '--name-only', rev).toString().split('\n').filter((name) => /^[^/]+\.(js|css|html)$/.test(name)).map((name) => { try { return [name, git('show', `${rev}:${name}`)]; } catch { return [name, null]; } }) : []);
  const server = http.createServer((request, response) => {
    const name = decodeURIComponent(request.url.split('?')[0]).replace(/^\//, '') || 'index.html';
    const send = (error, body) => { response.writeHead(error || !body ? 404 : 200, { 'content-type': TYPES[path.extname(name)] || 'application/octet-stream', 'cache-control': 'no-store' }); response.end(body || ''); };
    if (old.has(name)) send(null, old.get(name)); else fs.readFile(path.join(root, name), send);
  }).listen(0, '127.0.0.1', () => resolve({ url: `http://localhost:${server.address().port}`, close: () => server.close(), old: [...old.keys()] }));
});
exports.chrome = (args = []) => require(process.env.PLAYWRIGHT_MODULE).chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', ...args] });
