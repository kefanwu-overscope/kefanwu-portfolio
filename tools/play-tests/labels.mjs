// The site's modules as the site itself names them (with their ?v labels), found by following its own pages from file to file, and the names the
// plays use for them. One module under two names is fetched and run twice, so a play must use the site's name exactly.
//   node tools/play-tests/labels.mjs            says which names in play/<date>/ and in the bench are old
//   node tools/play-tests/labels.mjs --write    brings them up to date (after the base has moved)
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { posix } from 'node:path';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
// The plays run in the page of the hall, so its names count; a module it does not load itself has the name of the project pages, and one that only the plays load the newest of their own.
const STUDIO = ['experience.html'], PROJECTS = ['project-3d.html', 'case-study.html'];
export const PLACES = ['play/20270204', 'play/20270204/hall', 'play/20270204/walk', 'tools/studio-play-20270119', 'tools/studio-play-20270119/example'];
const NAMED = /["'`]((?:\.{1,2}\/|\/)?[\w@./-]+\.js(?:\?v=[\w.-]+)?)["'`]/g; // a module's name in a string, whoever loads it (import, import(), a script tag)
const COMPOSED = /\$\{[^`}]*\}([\w.-]+\.js(?:\?v=[\w.-]+)?)`/g; // (its folder is put together first: `${base}shop-materials.js`)
const IMPORTED = /\b(?:from|import)\s*\(?\s*["']((?:\.{1,2}\/)[^"']+?\.js(?:\?v=[^"']*)?)["']/g;
const strip = (code) => code.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/[^\n]*/gm, '');

// path -> its names, the first one found first
export function siteModules({ root = ROOT } = {}) {
  const studio = follow(root, STUDIO), rest = follow(root, PROJECTS);
  return { of: (path) => [...(studio.names.get(path) || rest.names.get(path) || [])], composed: new Set([...studio.composed, ...rest.composed]), size: new Set([...studio.names.keys(), ...rest.names.keys()]).size };
}
function follow(root, pages) {
  const names = new Map(), composed = new Set(), seen = new Set(), queue = pages.filter((page) => existsSync(root + page));
  while (queue.length) {
    const file = queue.shift(); if (seen.has(file)) continue; seen.add(file);
    const code = file.endsWith('.html') ? readFileSync(root + file, 'utf8').replace(/<!--[\s\S]*?-->/g, '') : strip(readFileSync(root + file, 'utf8'));
    for (const [, name] of code.matchAll(COMPOSED)) composed.add(name);
    for (const [, name] of code.matchAll(NAMED)) {
      const [plain, label] = name.split('?'), beside = plain.startsWith('/') ? plain.slice(1) : posix.normalize(posix.join(posix.dirname(file), plain));
      const path = [beside, posix.normalize(plain)].find((one) => !one.startsWith('..') && existsSync(root + one)); // (a page's script may name a file from the page's own folder)
      if (!path || path.startsWith('play/') || path.startsWith('tools/') || path.startsWith('vendor/')) continue;
      if (!names.has(path)) names.set(path, new Set()); names.get(path).add(label ? `${path}?${label}` : path); queue.push(path);
    }
  }
  return { names, composed };
}
// every name of a site's module in the plays: { file, name, path, used, wanted: the site's names, right }
export function playNames({ root = ROOT, site = siteModules({ root }), places = PLACES } = {}) {
  const found = [];
  for (const place of places) for (const one of readdirSync(root + place)) {
    if (!/\.js$/.test(one)) continue; const file = `${place}/${one}`;
    for (const [, name] of strip(readFileSync(root + file, 'utf8')).matchAll(IMPORTED)) {
      const used = posix.normalize(posix.join(place, name)), path = used.split('?')[0]; if (path.startsWith('play/') || path.startsWith('tools/') || path.startsWith('vendor/')) continue;
      const wanted = site.of(path); found.push({ file, name, path, used, wanted, right: wanted.length ? wanted.includes(used) : site.composed.has(posix.basename(used)) });
    }
  }
  // a module that only the plays load (the hall's page has a script of its own): one name among themselves, the newest
  const date = (name) => name.match(/\d{8}/g)?.at(-1) || ''; for (const one of found) if (!one.wanted.length && !one.right) { one.wanted = [found.filter((other) => other.path === one.path).map((other) => other.used).sort((a, b) => date(b).localeCompare(date(a)))[0]]; one.right = one.used === one.wanted[0]; }
  return found;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fileURLToPath(new URL(`file:///${process.argv[1].replaceAll('\\', '/')}`))) {
  const old = playNames().filter((one) => !one.right), write = process.argv.includes('--write');
  for (const one of old) {
    if (!one.wanted.length) { console.log(`${one.file}: the site does not load ${one.path}`); continue; }
    const next = one.name.split('?')[0] + (one.wanted[0].includes('?') ? `?${one.wanted[0].split('?')[1]}` : ''); console.log(`${one.file}: ${one.name} -> ${next}`);
    if (write) writeFileSync(ROOT + one.file, readFileSync(ROOT + one.file, 'utf8').replaceAll(one.name, next));
  }
  console.log(old.length ? `${old.length} old${write ? ', rewritten where the site has the module' : ''}` : 'all names are the site\'s'); process.exitCode = old.length && !write ? 1 : 0;
}
