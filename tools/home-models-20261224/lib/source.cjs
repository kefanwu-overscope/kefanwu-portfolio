'use strict';
// One commit of one clone, read through git: never its working folder, so somebody else's unfinished edits cannot reach a picture, and a render
// can be made again from the commit named in the project's file.
const crypto = require('crypto'), fs = require('fs'), http = require('http'), path = require('path');
const { execFileSync } = require('child_process');
const { HOME } = require('./paths.cjs');

const sha = (data) => crypto.createHash('sha256').update(data).digest('hex');
const git = (repo, ...args) => execFileSync('git', ['-C', repo, ...args], { maxBuffer: 1 << 29, stdio: ['ignore', 'pipe', 'pipe'] });

function openSource(repo, commit) {
  const full = git(repo, 'rev-parse', `${commit}^{commit}`).toString().trim();
  const files = new Map(git(repo, 'ls-tree', '-r', '-z', full).toString('utf8').split('\0').filter(Boolean).map((line) => {
    const tab = line.indexOf('\t'), [, , id] = line.slice(0, tab).split(' ');
    return [line.slice(tab + 1), id];
  }));
  const cache = new Map();
  return {
    commit: full, files,
    has: (name) => files.has(name),
    read(name) {
      if (!files.has(name)) throw new Error(`${name} is not in ${full.slice(0, 8)}`);
      if (!cache.has(name)) cache.set(name, git(repo, 'cat-file', 'blob', files.get(name)));
      return cache.get(name);
    },
    json(name) { return JSON.parse(this.read(name).toString('utf8')); },
    sha(name) { return sha(this.read(name)); },
    // A copy on disk of some of its files, for the steps that run in Node or Python.
    copy(names, folder) {
      for (const name of names) {
        const to = path.join(folder, name);
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.writeFileSync(to, this.read(name));
      }
    },
  };
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css',
  '.webp': 'image/webp', '.png': 'image/png', '.gz': 'application/gzip', '.bin': 'application/octet-stream', '.glb': 'model/gltf-binary' };

// The page a picture is taken on: the site from the commit, this folder at /__home/, and the project's own scratch
// folder at /__work/, which also takes what the page hands back.
// Any free port, so several people can render at once. `used` lists every file of the commit that was really read, with its git name.
async function serve(source, saveTo) {
  const used = new Map(), missing = [];
  const server = http.createServer(async (request, response) => {
    const at = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    try {
      if (request.method === 'POST') {
        const name = at.replace(/^\/__save\//, '');
        if (!/^[\w.-]+(\/[\w.-]+)*$/.test(name) || name.includes('..')) { response.writeHead(400); return response.end(); }
        const parts = []; for await (const part of request) parts.push(part);
        const file = path.join(saveTo, name);
        fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.concat(parts));
        response.writeHead(200); return response.end('saved');
      }
      let data;
      if (at.startsWith('/__home/')) {
        const file = path.resolve(HOME, `.${path.sep}${at.slice(8)}`);
        if (!file.startsWith(HOME + path.sep)) { response.writeHead(403); return response.end(); }
        data = fs.readFileSync(file);
      } else if (at.startsWith('/__work/')) {
        const file = path.resolve(saveTo, `.${path.sep}${at.slice(8)}`);
        if (!file.startsWith(path.resolve(saveTo) + path.sep)) { response.writeHead(403); return response.end(); }
        data = fs.readFileSync(file);
      } else {
        const name = at.slice(1);
        data = source.read(name); used.set(name, source.files.get(name));
      }
      response.writeHead(200, { 'content-type': TYPES[path.extname(at)] || 'application/octet-stream', 'content-length': data.length, 'cache-control': 'no-store' });
      return response.end(data);
    } catch { missing.push(at); response.writeHead(404); return response.end('not found'); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { origin: `http://127.0.0.1:${server.address().port}`, used, missing, close: () => { server.close(); server.closeAllConnections?.(); } };
}

module.exports = { openSource, serve, sha, git };
