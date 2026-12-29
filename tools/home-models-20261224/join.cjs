'use strict';
// After the models are made: the homepage's new frame manifest, and every place in the site that has to name the new files.
//   node tools/home-models-20261224/join.cjs [<key> ...] [--apply] [--label <cache label>] [--part <name>]
// No key: every project in sets/ that has all five steps; the others are named and left out. Without --apply nothing changes; the list goes to the screen and, with the exact old and new text of each place,
// to <HOME_MODELS_WORK>/join.json. Run it on the branch that has the projects' tours in it. It reads the files as they are now and can be run again: a
// place that already names the new files is left alone, and a project joined before stays as it is when only another one is named.
const fs = require('fs'), path = require('path');
const P = require('./lib/paths.cjs'), { openSource, sha, git } = require('./lib/source.cjs');

const words = process.argv.slice(2), apply = words.includes('--apply'), at = words.indexOf('--label'), LABEL = at < 0 ? P.REVISION : words.splice(at, 2)[1];
// --part <name>: the homepage manifest gets that name after the day, for two branches that each change it on one day (their merge writes the day's own).
const part = words.indexOf('--part'), PART = part < 0 ? '' : `-${words.splice(part, 2)[1]}`;
let keys = words.filter((word) => !word.startsWith('--'));
const asked = keys.length > 0;
if (!asked) keys = fs.readdirSync(path.join(__dirname, 'sets')).filter((name) => name.endsWith('.json')).map((name) => name.slice(0, -5));
if (!keys.length) { console.error('No project has been made yet (sets/ is empty).'); process.exit(2); }

const published = openSource(P.ROOT, P.PUBLISHED), texts = new Map(), edits = [], byHand = [], waiting = [], problems = [];
const full = (name) => path.join(P.ROOT, name), exists = (name) => fs.existsSync(full(name));
const text = (name) => { if (!texts.has(name)) texts.set(name, fs.readFileSync(full(name), 'utf8')); return texts.get(name); };
// One place: the text that is there and the text that belongs there. Refused unless it is there exactly as often as said.
function edit(file, before, after, what, times = 1) {
  if (before === after) return false;
  const count = text(file).split(before).length - 1;
  if (count !== times) { problems.push(`${file}: found ${count} times instead of ${times}: ${before.slice(0, 90)}`); return false; }
  texts.set(file, text(file).split(before).join(after)); edits.push({ file, what, before, after });
  return true;
}
const changed = (file) => edits.some((one) => one.file === file);
const rx = (string) => string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---- 1. what was made: all of a project's pictures from one package, every file with the bytes its record names
const order = Object.keys(published.json(/data-manifest="([^"]+)"/.exec(published.read('index.html').toString('utf8'))[1]).projects);
keys.sort((a, b) => order.indexOf(a) - order.indexOf(b));
const sets = Object.fromEntries(keys.map((key) => [key, JSON.parse(fs.readFileSync(P.record(key), 'utf8'))])), settings = Object.fromEntries(keys.map((key) => [key, JSON.parse(fs.readFileSync(P.project(key), 'utf8'))]));
const at_ = (url) => url.split('?v=');
// Every project has all five steps, but for one the room stays as it is for (project.json, exhibit.keep: why).
const stepsOf = (key) => ['cover', 'frames', 'lines', 'arrival', ...(settings[key].exhibit?.keep ? [] : ['exhibit'])];
for (const key of keys) {
  const set = sets[key], steps = stepsOf(key);
  if (!asked && steps.some((step) => !set[step])) { waiting.push(`${key}: no ${steps.filter((step) => !set[step]).join(', ')} yet`); continue; }
  for (const step of steps) {
    if (!set[step]) problems.push(`${key}: no ${step} yet`);
    else if (set[step].manifestSha256 !== set.package.sha256 || !path.basename(settings[key].package.manifest).includes(set[step].manifestSha256.slice(0, 16))) problems.push(`${key}: the ${step} was made from another package than ${path.basename(settings[key].package.manifest)}: make it again`);
  }
  if (steps.some((step) => !set[step])) continue;
  const named = [...set.cover.srcset.map((one) => one.url), ...set.frames.entry.frames, ...set.frames.entry.chunks.map((one) => one.url), ...(set.exhibit ? [`${set.exhibit.entry.url}?v=${set.exhibit.entry.sha256.slice(0, 12)}`] : []),
    `${set.lines.row[6]}${key}-600.webp?v=${set.lines.row[0]}`, `${set.lines.row[6]}${key}.webp?v=${set.lines.row[1]}`];
  const gone = named.filter((url) => !exists(at_(url)[0])), more = gone.length - 4;
  for (const url of named) { const [file, v] = at_(url); if (!exists(file)) gone.indexOf(url) < 4 && problems.push(`${key}: ${file} is not here${file.includes(P.DAY) ? '' : " (it comes with the project's tour: merge that first)"}`); else if (sha(fs.readFileSync(full(file))).slice(0, 12) !== v) problems.push(`${key}: ${file} has other bytes than its record says`); }
  if (more > 0) problems.push(`${key}: and ${more} more files are not here`);
  if (!exists(set.package.manifest)) problems.push(`${key}: ${set.package.manifest} is not here: merge the project's tour first`);
}
const whole = keys.filter((key) => stepsOf(key).every((step) => sets[key][step])), inRoom = whole.filter((key) => sets[key].exhibit);

// ---- 2. the homepage's frame manifest: a copy of the one the page names now, with these entries in it
const oldManifest = /data-manifest="([^"]+)"/.exec(published.read('index.html').toString('utf8'))[1], newManifest = `assets/exploded/manifest-white-${P.DAY}${PART}.json`, manifest = JSON.parse(text(/data-manifest="([^"]+)"/.exec(text('index.html'))[1]));
for (const key of whole) manifest.projects[key] = { ...manifest.projects[key], ...sets[key].frames.entry };
manifest.revision = P.REVISION;
Object.assign(manifest.chunkTransport, { frameCount: 0, chunkCount: 0, bytes: 0 });
for (const project of Object.values(manifest.projects)) { manifest.chunkTransport.frameCount += project.frames.length; manifest.chunkTransport.chunkCount += project.chunks.length; manifest.chunkTransport.bytes += project.chunkBytes; }
if (published.has(newManifest)) problems.push(`${newManifest} is published: this round needs a new day (lib/paths.cjs)`);

// ---- 3. index.html: the manifest, and each card's cover
edit('index.html', /data-manifest="([^"]+)"/.exec(text('index.html'))[0], `data-manifest="${newManifest}"`, "the homepage's frame manifest");
const picture = (html, key) => { const from = html.indexOf(`id="project-${key}"`), start = html.indexOf('<img ', from); return html.slice(start, html.indexOf('>', start) + 1); };
const SIZES = (zoom) => `(max-width: 600px) min(64vw, 308px), ${[[720, 60, 2], [1000, 96, 2], [1100, 128, 3], [1568, 184, 3]].map(([to, gaps, columns]) => `(max-width: ${to}px) calc((100vw - ${gaps}px)${zoom === 1 ? '' : ` * ${zoom}`} / ${columns})`).join(', ')}, ${Math.round(462 * zoom)}px`;
for (const key of whole) {
  const img = picture(text('index.html'), key), { srcset } = sets[key].cover, wide = settings[key].windows?.wide;
  let next = img.replace(/ src="[^"]*"/, ` src="${srcset.find((one) => one.width === 960).url}"`).replace(/ srcset="[^"]*"/, ` srcset="${srcset.map((one) => `${one.url} ${one.width}w`).join(', ')}"`);
  // (the first step, up to 480 px, is the phone card's: tools/phone-cards-20270118/crops.py writes it with the crop, after this)
  if (wide) next = next.replace(/ sizes="(\(max-width: 480px\) \d+vw, )?[^"]*"/, (_, phoneCard = '') => ` sizes="${phoneCard}${SIZES(wide.zoom)}"`);
  if (settings[key].alt) next = next.replace(/ alt="[^"]*"/, ` alt="${settings[key].alt}"`);
  else byHand.push({ key, where: 'index.html', what: `the cover's alt text still says ${/ alt="[^"]*"/.exec(img)[0].trim()}: does it fit the new picture? (project.json, "alt")` });
  edit('index.html', img, next, `${key}: the card's cover${wide ? ', and the size it is drawn at' : ''}`);
}

// ---- 4. home-20261120.css: how much of the plate a card shows, where a project asks for a change (project.json, "windows")
const css = 'home-20261120.css', num = (v) => String(v).replace(/^0\./, '.');
for (const key of whole) {
  const { wide, phone } = settings[key].windows || {}, row = `.white-home .project-card[data-project="${key}"] {`;
  if (phone) { const was = new RegExp(`^  ${rx(row)}[^\\n]*?\\}`, 'm').exec(text(css))[0]; edit(css, was, `  ${row} --zoom: ${phone.zoom.toFixed(2)}; --cx: ${phone.cx.toFixed(3)}; --cy: ${phone.cy.toFixed(3)}; }`, `${key}: the card's crop on a phone`); }
  if (wide) {
    const was = new RegExp(`^${rx(row)}[^\\n]*?\\}`, 'm').exec(text(css)), line = `${row} --zoom: ${wide.zoom};${wide.cy && wide.cy !== .5 ? ` --cy: ${num(wide.cy)};` : ''} }`;
    if (was) edit(css, was[0], line, `${key}: the card's size from 601 px up`);
    else if (wide.zoom !== 1) { const last = [...text(css).matchAll(/^\.white-home \.project-card\[data-project="\w+"\] \{ --zoom: [^\n]*\n/gm)].at(-1)[0]; edit(css, last, `${last}${line}\n`, `${key}: the card's size from 601 px up`); }
    const test = 'tools/room-tests/home-catalogue.test.mjs', pinned = /assert\.deepEqual\(wide, (\{[^}]*\})\);/.exec(text(test))[1], now = { ...Function(`return ${pinned}`)() };
    if (wide.zoom === 1) delete now[key]; else now[key] = String(wide.zoom);
    edit(test, pinned, `{ ${Object.entries(now).map(([name, zoom]) => `${name}: '${zoom}'`).join(', ')} }`, `${key}: the enlarged cards the test knows`);
  }
}

// ---- 5. the card's line drawing and the arrival's
for (const key of whole) {
  const lines = 'card-drawing-20261027.js', [small, big, left, right, q10, q90, folder] = sets[key].lines.row, was = new RegExp(`^    ${key}: \\[[^\\n]*\\],$`, 'm').exec(text(lines))?.[0];
  if (was) edit(lines, was, `    ${key}: ["${small}", "${big}", ${left}, ${right}, ${q10}, ${q90}, "${folder}"],`, `${key}: the card's line drawing`);
  else problems.push(`${lines}: no row for ${key}`);
  const [tag, steps, date] = sets[key].arrival.row, wanted = `${key}: ['${tag}', ${steps}, '${date}']`, cover = path.posix.dirname(at_(sets[key].cover.srcset[0].url)[0]) + '/';
  if (!text('project-motion-arrival.js').includes(wanted)) byHand.push({ key, where: 'project-motion-arrival.js', what: `the detail page's drawing: TOUR_DRAWINGS has to hold ${wanted} (the project's tour puts it there; if it holds another one, the tour's cover and this one are not the same picture)` });
  if (!new RegExp(`TOUR_COVERS = \\{[^}]*\\b${key}: '${rx(cover)}'`).test(text('case-study.js'))) byHand.push({ key, where: 'case-study.js, case-study.html, project-3d.html', what: `the detail page's cover: TOUR_COVERS and the two pages' inline preload have to name ${cover} (the project's tour puts it there)` });
}

// ---- 5b. the last block of the page before it, which shows this project's cover as the next one: the card's, not the one published before
{
  const page = 'case-study.js', test = 'tools/room-tests/next-project.test.mjs', code = text(page).replaceAll('\r\n', '\n') === text(page) ? text(page) : null;
  const first = "const tourCover = (name) => name === key && Boolean(tourKey) && has(TOUR_COVERS, name);", then = "const tourCover = (name) => (name === key ? Boolean(tourKey) : NEW_CARDS.includes(name)) && has(TOUR_COVERS, name);";
  const list_ = (names) => `const NEW_CARDS = [${names.map((name) => `'${name}'`).join(', ')}];`, listed = /const NEW_CARDS = \[([^\]]*)\];/.exec(code || ''), had = [...(listed?.[1] || '').matchAll(/'(\w+)'/g)].map((found) => found[1]);
  const fresh = whole.filter((key) => !had.includes(key) && new RegExp(`TOUR_COVERS = \\{[^}]*\\b${key}: `).test(code || ''));
  if (fresh.length && (listed || code.includes(first))) {
    if (listed) edit(page, listed[0], list_([...had, ...fresh]), `${fresh.join(', ')}: the next project's picture at the foot of the page before it`);
    else {
      edit(page, `  ${first}`, `  // Projects whose homepage card shows the tour's model: the next project's picture on the page before them does too.\n  ${list_(fresh)}\n  ${then}`, `${fresh.join(', ')}: the next project's picture at the foot of the page before it`);
      const note = /  \/\/ A tour whose model is newer [^\n]*\n  \/\/ [^\n]*keep the published one\.\n/.exec(text(page));
      if (note) edit(page, note[0], "  // A tour whose model is newer than the pinned story's has covers of its own; ?story=classic keeps the published one.\n", 'the note above the covers');
      const pinned = /\/\/ \(a project whose tour has a cover of its own[^\n]*\n(assert\.match\(renderer, [^\n]*name === key && Boolean[^\n]*)\n/.exec(text(test)), files = 'const TOUR_COVERS = {}, tourCover = () => false;';
      if (pinned) edit(test, pinned[0], `// (a project whose tour has a cover of its own, TOUR_COVERS, shows it here from the day its homepage card does, NEW_CARDS)\nassert.match(renderer, /${rx(then)}/);\n`, 'how the next picture is chosen');
      if (pinned && text(test).includes(files)) edit(test, files, "${renderer.match(/const (?:TOUR_COVERS|NEW_CARDS) = .*?;/g).join(' ')} const tourCover = (name) => NEW_CARDS.includes(name) && name in TOUR_COVERS;", 'how the next picture is chosen');
      else byHand.push({ key: fresh.join(', '), where: test, what: 'it pins the older way the next picture is chosen' });
    }
    // A picture that was drawn larger there because its old model stood small and low stands as it is now.
    for (const key of fresh) {
      const frame = new RegExp(`(const nextFrame = \\{[^;]*?)\\b${key}: \\[[^\\]]*\\](?:, )?`).exec(text(page));
      if (!frame) continue;
      edit(page, frame[0], frame[1], `${key}: the next picture's enlargement, set for the old cover, is taken out: look at it`);
      const names = new RegExp(`assert\\.deepEqual\\(Object\\.keys\\(frames\\), \\[([^\\]]*)\\]\\);`).exec(text(test));
      if (names) edit(test, names[0], names[0].replace(names[1], names[1].split(', ').filter((name) => name !== `'${key}'`).join(', ')), `${key}: no enlarged next picture any more`);
    }
  } else if (fresh.length || whole.some((key) => !had.includes(key))) for (const key of whole.filter((name) => !had.includes(name))) byHand.push({ key, where: `${page} (coverFiles, nextCover, nextFrame) and ${test}`, what: "the last block of the page before this project still shows the old cover as the next one" });
}

// ---- 6. the studio room
const same = JSON.stringify, index = `${P.ROOM}/index.json`, list = 'experience-exhibits.js', room = JSON.parse(text(index)), block = /export const ROOM_EXHIBITS = Object\.freeze\(([\s\S]*?)\);\r?\n\/\/ GENERATED CATALOG END/.exec(text(list))[1], catalog = JSON.parse(block);
for (const key of inRoom) {
  const { entry } = sets[key].exhibit, { url, bytes, triangles, bounds, frontYaw } = entry, short = { url, bytes, triangles, bounds, frontYaw };
  const inside = (one) => `  "${key}": ${JSON.stringify(one, null, 2).replaceAll('\n', '\n  ')}`, deeper = (one) => `    "${key}": ${JSON.stringify(one, null, 2).replaceAll('\n', '\n    ')}`;
  if (same(catalog[key]) !== same(short)) edit(list, inside(catalog[key]), inside(short), `${key}: the room's exhibit`);
  if (same(room.projects[key]) !== same(entry)) edit(index, deeper(room.projects[key]), deeper(entry), `${key}: the room's exhibit, its record`);
  catalog[key] = short;
  const size = (b) => b.max.map((v, i) => (v - b.min[i]).toFixed(2)).join(' x '), before = published.json(index).projects[key];
  if (size(before.bounds) !== size(bounds) || Math.abs(before.frontYaw - frontYaw) > .02) byHand.push({ key, where: 'experience.js', what: `look at the exhibit in the room: its box was ${size(before.bounds)} and is ${size(bounds)}, its front turned from ${before.frontYaw.toFixed(2)} to ${frontYaw.toFixed(2)}; the shelf it stands on was set for the old one` });
  const studio = JSON.parse(text('assets/studio-motion/index.json')).projects[key].manifest;
  if (`assets/studio-motion/${studio}` !== sets[key].package.manifest) byHand.push({ key, where: 'assets/studio-motion/index.json', what: `still names ${studio}; tools/room-exhibits/validate.mjs and any page without the tour read it` });
}
const total = Object.values(catalog).reduce((sum, one) => ({ bytes: sum.bytes + one.bytes, triangles: sum.triangles + one.triangles }), { bytes: 0, triangles: 0 }), before = Object.values(published.json(index).projects).reduce((sum, one) => ({ bytes: sum.bytes + one.bytes, triangles: sum.triangles + one.triangles }), { bytes: 0, triangles: 0 });

// ---- 7. vercel.json: the new folders and files never change
// An exhibit made once more has another name: its rule of this round is turned over to it, and a rule of a published file stays.
const live = new Set(JSON.parse(published.read('vercel.json').toString('utf8')).headers.map((rule) => rule.source));
for (const key of inRoom) for (const { source } of JSON.parse(text('vercel.json')).headers) {
  const now = `/${sets[key].exhibit.entry.url}`;
  if (source.startsWith(`/${P.ROOM}/${key}.`) && source !== now && !live.has(source)) edit('vercel.json', `"${source}"`, `"${now}"`, `${key}: the cache rule of the exhibit made before`);
}
const rules = [], had = new Set(JSON.parse(text('vercel.json')).headers.map((rule) => rule.source));
for (const key of whole) for (const source of sets[key].cover.srcset.slice(0, 1).map((one) => `/${path.posix.dirname(one.url)}/:path*`).concat(`/${sets[key].frames.entry.poster.split('/sd/')[0]}/:path*`, `/${sets[key].lines.row[6]}:path*`, `/assets/detail-drawing-${sets[key].arrival.row[2]}/:path*`, ...(sets[key].exhibit ? [`/${sets[key].exhibit.entry.url}`] : []))) {
  if (had.has(source)) continue;
  had.add(source); rules.push(source);
}
if (rules.length) {
  const end = /\r?\n  \]\r?\n\}\s*$/.exec(text('vercel.json'))[0], line = end.startsWith('\r') ? '\r\n' : '\n';
  const added = rules.map((source) => `,\n    ${JSON.stringify({ source, headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] }, null, 2).replaceAll('\n', '\n    ')}`).join('').replaceAll('\n', line);
  edit('vercel.json', end, added + end, `cache rules for ${rules.join(', ')}`);
}

// ---- 8. the content check's list of assets that may be new
{
  const file = 'tools/readability-tests/verify.mjs', mark = `// ${P.REVISION}: new models on the homepage and in the studio`, folders = [P.COVERS, P.FRAMES.replace(/\/sd$/, ''), P.LINES, P.ARRIVAL].map((folder) => `'${folder}/'`).join(', ');
  const line = `    [${folders}].some(prefix => name.startsWith(prefix)) || [${[`'${newManifest}'`, ...Object.values(catalog).filter(({ url }) => !published.has(url)).map(({ url }) => `'${url}'`)].join(', ')}].includes(name)`;
  const own = new RegExp(`${rx(mark)}[^\\n]*\\n([^\\n]*);`).exec(text(file));
  if (own) edit(file, own[1], line, 'the files the content check allows');
  else { const tail = /([^\n]*);(\r?\n  assert\.deepEqual\(changed\.filter\(name => !presentationAssets\(name\)\))/.exec(text(file)); edit(file, tail[0], `${tail[1]} ||\n    ${mark}.\n${line};${tail[2]}`, 'the files the content check allows'); }
}

// ---- 9. cache labels: a changed script or style is asked for by a new name, and so is every script that asks for it, up to the page
const root = fs.readdirSync(P.ROOT).filter((name) => /\.(html|js|css)$/.test(name)), tests = fs.readdirSync(full('tools/room-tests')).filter((name) => name.endsWith('.mjs')).map((name) => `tools/room-tests/${name}`), done = new Set();
function relabel(file) {
  if (done.has(file)) return; done.add(file);
  const pattern = new RegExp(`(?<![\\w-])${rx(file)}\\?v=([\\w.-]+)`, 'g'), olds = new Set();
  for (const name of root) {
    if (name === file) continue;
    for (const [whole_, old] of new Map([...text(name).matchAll(pattern)].map((found) => [found[0], found[1]]))) {
      if (old === LABEL) continue;
      olds.add(old); edit(name, whole_, `${file}?v=${LABEL}`, `asks for the changed ${file}`, text(name).split(whole_).length - 1);
      if (name.endsWith('.js')) relabel(name);
    }
  }
  for (const test of tests) for (const old of olds) for (const [a, b] of [[`${file}?v=${old}`, `${file}?v=${LABEL}`], [`${file.replaceAll('.', '\\.')}\\?v=${old}`, `${file.replaceAll('.', '\\.')}\\?v=${LABEL}`], [`['${file}', '${old}']`, `['${file}', '${LABEL}']`]]) {
    const times = text(test).split(a).length - 1; if (times) edit(test, a, b, `the label of ${file}`, times);
  }
  // A test that lists files in one place and their common label in another cannot be changed by rule.
  for (const test of tests) for (const old of olds) if (new RegExp(`'${rx(file)}'(?=[:,])(?!, '${rx(LABEL)}')`).test(text(test)) && text(test).includes(`?v=${old}`)) byHand.push({ key: 'label', where: test, what: `lists ${file} among the files asked for by ${old}; it is ${LABEL} now` });
}
for (const file of root.filter((name) => !name.endsWith('.html') && changed(name))) relabel(file);
for (const test of tests) { const was = `data-manifest="${oldManifest}"`, times = text(test).split(was).length - 1; if (times) edit(test, was, `data-manifest="${newManifest}"`, "the homepage's frame manifest", times); }

// ---- 10. who still names what these projects no longer show
const left = [];
for (const key of whole) {
  const html = published.read('index.html').toString('utf8'), old = published.json(index).projects[key], row = new RegExp(`^    ${key}: \\["(\\w+)", "(\\w+)"`, 'm').exec(published.read('card-drawing-20261027.js').toString('utf8'));
  const names = new Set([...picture(html, key).matchAll(/([\w/.-]+\/[\w.-]+\.webp)\?v=(\w+)/g)].flatMap((found) => [found[1], found[2]]).concat(old?.url, old?.sha256.slice(0, 16), row?.[1], row?.[2]).filter((name) => name && !JSON.stringify(sets[key]).includes(name)));
  for (const file of git(P.ROOT, 'ls-files', '-z', '*.html', '*.js', '*.css', '*.mjs', '*.cjs', '*.md').toString('utf8').split('\0').filter((name) => name && !name.startsWith('vendor/') && exists(name))) {
    const found = [...names].filter((name) => text(file).includes(name)); if (found.length) left.push({ key, file, names: found });
  }
}

// ---- the answer
const result = { label: LABEL, keys: whole, manifest: { file: newManifest, copyOf: oldManifest, totals: manifest.chunkTransport }, room: { before, after: total }, edits, byHand, stillNamed: left, problems };
if (process.env.HOME_MODELS_WORK) fs.writeFileSync(path.join(process.env.HOME_MODELS_WORK, 'join.json'), JSON.stringify(result, null, 2));
console.log(`${whole.join(', ') || 'nothing whole yet'}: ${newManifest} (${manifest.chunkTransport.frameCount} frames, ${manifest.chunkTransport.chunkCount} chunks, ${manifest.chunkTransport.bytes} bytes)`);
console.log(`room: ${before.bytes} -> ${total.bytes} bytes, ${before.triangles} -> ${total.triangles} triangles${total.bytes > before.bytes || total.triangles > before.triangles ? '   HEAVIER THAN PUBLISHED' : ''}`);
for (const one of new Set(edits.map(({ file, what }) => `  ${file}: ${what}`))) console.log(one);
if (whole.length) byHand.push({ key: whole.join(', '), where: 'home-20261120.css and index.html', what: 'the phone cards\' crops (up to 480 px): python tools/phone-cards-20270118/crops.py --write, after --apply' });
if (byHand.length) console.log('By hand:'); for (const { key, where, what } of byHand) console.log(`  ${key}, ${where}: ${what}`);
if (left.length) console.log('Still named (the pinned story, records and history may keep them):'); for (const { key, file, names } of left) console.log(`  ${key}, ${file}: ${names.slice(0, 2).join(', ')}${names.length > 2 ? ` and ${names.length - 2} more` : ''}`);
if (!whole.length && !problems.length) problems.push('nothing to join: no project in sets/ has all five steps');
if (waiting.length) console.log('Left out:'); for (const line of waiting) console.log(`  ${line}`);
if (problems.length) { console.log('Not ready:'); for (const problem of problems) console.log(`  ${problem}`); process.exit(1); }
if (apply) {
  fs.writeFileSync(full(newManifest), `${JSON.stringify(manifest, null, 2)}\n`);
  for (const [file, now] of texts) if (changed(file)) fs.writeFileSync(full(file), now);
  console.log(`Written: ${newManifest} and ${new Set(edits.map((one) => one.file)).size} files.`);
}
