// A tiny static server for the look mock-ups. `over` maps address prefixes to other folders (a snapshot, scratch pictures).
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.wasm': 'application/wasm' };
exports.root = path.resolve(__dirname, '../../..');
exports.serve = (over = {}) => new Promise((done) => {
  const server = http.createServer((req, res) => {
    const name = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let base = exports.root, rest = name;
    for (const [prefix, folder] of Object.entries(over)) if (name.startsWith(prefix)) { const file = path.join(folder, name.slice(prefix.length)); if (fs.existsSync(file) && fs.statSync(file).isFile()) { base = folder; rest = name.slice(prefix.length); break; } }
    const file = path.join(base, rest);
    if (!path.resolve(file).startsWith(path.resolve(base)) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPE[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(0, '127.0.0.1', () => done({ server, origin: `http://127.0.0.1:${server.address().port}` }));
});
