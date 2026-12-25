'use strict';
// Everything the homepage, the arrival and the studio room show of one model, from one package.
//   node tools/home-models-20261224/make.cjs <key> [cover] [frames] [lines] [arrival] [exhibit] [--from <clone>] [--only 0,75,149] [--card <name>] [--at <commit>] [--look]
// No step named: all five, in this order. --from: the clone that holds the commit in project.json (default: this one). --only: just these frames, to
// look at. --card: another movement to try, projects/<key>/<name>.mjs, to look at.
// see: the exhibit made last, beside the model, to look at. --at: the same drawn by another commit, to compare. --look: nothing goes into the repository. What each step does, and what it refuses: README.md.
const crypto = require('crypto'), fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const P = require('./lib/paths.cjs'), { openSource, serve } = require('./lib/source.cjs'), { onStage } = require('./lib/browser.cjs');

const STEPS = ['cover', 'frames', 'lines', 'arrival', 'exhibit'], ALSO = ['see'];
const words = process.argv.slice(2), option = (name) => { const at = words.indexOf(`--${name}`); return at < 0 ? null : words.splice(at, 2)[1]; }, flag = (name) => { const at = words.indexOf(`--${name}`); return at >= 0 && Boolean(words.splice(at, 1)); };
const from = option('from') || P.ROOT, only = (option('only') || '').split(',').filter(Boolean).map(Number), cardName = option('card') || 'card', at = option('at'), lookOnly = flag('look');
const [key, ...named] = words;
if (!key || named.some((step) => ![...STEPS, ...ALSO].includes(step))) { console.error(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 6).join('\n')); process.exit(2); }

const sha = (data) => crypto.createHash('sha256').update(data).digest('hex'), read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const project = read(P.project(key)), look = lookOnly || only.length > 0 || cardName !== 'card' || Boolean(at) || project.proof === true;
const scratch = P.scratch(key), record = fs.existsSync(P.record(key)) ? read(P.record(key)) : { key };
const source = openSource(from, at || project.package.commit || 'HEAD'), manifestSha = source.sha(project.package.manifest);
if (!path.basename(project.package.manifest).includes(manifestSha.slice(0, 16))) throw new Error('The package manifest does not carry its own hash in its name');
const published = openSource(P.ROOT, P.PUBLISHED), isPublished = published.has;
const say = (step, text) => console.log(`${key} ${step}: ${text}`);
fs.mkdirSync(scratch, { recursive: true });

function pictures(step, job) {
  const file = path.join(scratch, `${step}-job.json`), python = process.env.HOME_MODELS_PYTHON;
  if (!python) throw new Error('Set HOME_MODELS_PYTHON to a Python with numpy, scipy and Pillow.');
  fs.writeFileSync(file, JSON.stringify({ ...job, root: P.ROOT, scratch }));
  const run = spawnSync(python, ['-I', '-X', 'utf8', path.join(__dirname, 'images.py'), step, file], { encoding: 'utf8', stdio: ['ignore', 'inherit', 'pipe'] });
  if (run.status) throw new Error(run.stderr);
  return read(path.join(scratch, `${step}.json`));
}

// Are these the files that the site or the project's tour already has? Then those are used, and no second copy with another address is made.
// The same bytes come out on the machine that made them; another graphics card or encoder may be a few levels off, which is not another picture.
function already(step, made) {
  const prefix = project.published?.[step];
  if (!prefix) return null;
  const pairs = made.map(({ file, name }) => {
    const theirs = [prefix + name, prefix + name.replace(/^0(\d\d\.)/, '$1')].find(source.has);
    if (!theirs) throw new Error(`published.${step}: ${prefix}${name} is not in ${source.commit.slice(0, 8)}`);
    return { file, theirs, same: sha(fs.readFileSync(file)) === source.sha(theirs) };
  });
  const other = pairs.filter((pair) => !pair.same);
  let far = null;
  if (other.length) {
    if (step === 'exhibit') throw new Error(`The exhibit is not the published one: ${other[0].theirs}`);
    source.copy(other.map((pair) => pair.theirs), path.join(scratch, 'theirs'));
    const differences = pictures('compare', { pairs: other.map(({ file, theirs }) => [file, path.join(scratch, 'theirs', theirs)]) });
    far = Object.fromEntries(['max', 'mean', 'block'].map((name) => [name, Math.max(...differences.map((d) => d[name]))]));
    if (differences.some((d) => !d.same)) throw new Error(`Not the picture already at ${prefix}…: up to ${far.max} levels, ${far.block} over a block of 16 x 16 pixels, in ${other.length} of ${pairs.length} files. Either that one was made from another package or commit, or something here draws differently.`);
  }
  say(step, `${pairs.length - other.length} of ${pairs.length} files are byte for byte those at ${prefix}…${far ? `; the rest differ by the drawing's noise: at most ${far.max} levels in a pixel, ${far.block} in a block of 16 x 16` : ''}`);
  return { files: pairs.map(({ theirs }) => theirs), same: !other.length, ...(far ? { difference: far } : {}) };
}

// Puts one step's files in their dated place. A published file is never written again or taken away; this round's own earlier files of the same project are.
const isOut = (place) => (place.endsWith('/') ? [...published.files.keys()].some((name) => name.startsWith(place)) : isPublished(place));   // a name with / at its end: the whole folder
function place(step, files) {
  if (look) return;
  for (const old of record[step]?.placed || []) if (!isOut(old)) fs.rmSync(path.join(P.ROOT, old), { force: true, recursive: true });
  for (const { file, to } of files) {
    const target = path.join(P.ROOT, to);
    if (isPublished(to) && sha(fs.readFileSync(target)) !== sha(fs.readFileSync(file))) throw new Error(`${to} is published: this round needs a new day (lib/paths.cjs)`);
    fs.mkdirSync(path.dirname(target), { recursive: true }); fs.copyFileSync(file, target);
  }
}
function note(step, data, placed = []) {
  if (look) return;
  record.package = { ...project.package, commit: source.commit, sha256: manifestSha };
  record[step] = { ...data, manifestSha256: manifestSha, placed };
  fs.mkdirSync(path.dirname(P.record(key)), { recursive: true });
  fs.writeFileSync(P.record(key), `${JSON.stringify(record, null, 2)}\n`);
}
const versioned = (to, file) => `${to}?v=${sha(fs.readFileSync(file)).slice(0, 12)}`;

async function stage(step, query = {}) {
  const started = Date.now(), site = await serve(source, scratch);
  fs.rmSync(path.join(scratch, step), { recursive: true, force: true });
  try {
    const made = await onStage(site, { key, step, ...query });
    if (site.missing.length) throw new Error(`Not found: ${site.missing.join(', ')}`);
    // Everything of the commit that drew the picture, by its git name: the inspector, its finishes and the package.
    const drew = Object.fromEntries([...site.used].filter(([name]) => !name.startsWith('vendor/')).sort().map(([name, id]) => [name, id.slice(0, 12)]));
    say(step, `drawn in ${Math.round((Date.now() - started) / 1000)} s`);
    return { ...made, drew };
  } finally { site.close(); }
}
const made = ({ gpu, chrome, camera, drew }) => ({ gpu, chrome, camera, drew });

const DO = {
  async cover() {
    const drawn = await stage('cover', { widths: P.WIDTHS.join() }), seen = pictures('cover', { widths: P.WIDTHS });
    const files = P.WIDTHS.map((width) => ({ width, name: `${width}.webp`, file: path.join(scratch, 'out/cover', `${width}.webp`) }));
    const theirs = already('cover', files);
    if (seen.paper.some((v) => v < 254)) throw new Error(`The page behind the cover is not white: ${seen.paper}`);
    const to = theirs ? theirs.files : files.map(({ width }) => `${P.COVERS}/${key}-wide-${width}.webp`);
    const placed = theirs ? [] : files.map(({ file }, i) => ({ file, to: to[i] }));
    place('cover', placed);
    note('cover', { srcset: files.map(({ file, width }, i) => ({ width, url: theirs ? `${to[i]}?v=${source.sha(to[i]).slice(0, 12)}` : versioned(to[i], file) })), of: theirs ? 'already in the commit' : 'made here', ink: seen.ink, ...made(drawn) }, placed.map((one) => one.to));
    say('cover', `the model fills ${seen.ink.map((v) => v.toFixed(3)).join(' ')} (left top right bottom, shares of the plate)`);
  },

  async frames() {
    const card = (await import(`file:///${path.join(path.dirname(P.project(key)), `${cardName}.mjs`).replaceAll('\\', '/')}`)).default;
    // The card's small caption comes with its kind of movement (exploded.js).
    const caption = new RegExp(`^    ${card.mode}: \\{ label: "([^"]+)"`, 'm').exec(published.read('exploded.js').toString('utf8'))?.[1];
    if (!caption) throw new Error(`card.mjs: exploded.js knows no movement "${card.mode}"`);
    if (!card.what || !(card.pose || card.progress)) throw new Error('card.mjs needs what, and pose or progress');
    if (!fs.existsSync(path.join(scratch, 'cover/640.webp'))) await DO.cover();
    const drawn = await stage('frames', { card: cardName, ...(only.length ? { only: only.join() } : {}) }), seen = pictures('frames', { frames: card.frames, only });
    const numbers = only.length ? only : Array.from({ length: card.frames }, (_, i) => i), name = (i) => `${String(i).padStart(3, '0')}.webp`;
    const theirs = already('frames', numbers.map((i) => ({ name: name(i), file: path.join(scratch, 'out/frames', name(i)) })));
    if (seen.zero) say('frames', seen.zeroSameBytes ? 'frame 0 is the cover, byte for byte' : seen.zero.same ? `frame 0 was the cover but for the drawing's noise (at most ${seen.zero.max} levels in a pixel, ${seen.zero.block} in a block of 16 x 16): the cover's own file is used` : `frame 0 is not the cover: ${seen.zero.max} levels, ${seen.zero.block} in a block of 16 x 16`);
    if (only.length || theirs) return;
    const wrong = [];
    if (!seen.zeroSameBytes && !seen.zero.same) wrong.push('frame 0 is not the cover');
    if (seen.touchesEdge.length) wrong.push(`the model touches the plate's edge in frames ${seen.touchesEdge.slice(0, 8)}${seen.touchesEdge.length > 8 ? '…' : ''}`);
    if (seen.motion.jumps.length) wrong.push(`something jumps or flashes at frames ${seen.motion.jumps}`);
    if (seen.motion.last > .35) wrong.push(`the last frame is still moving (${seen.motion.last})`);
    const { windows: chosen = {} } = project, css = published.read('home-20261120.css').toString('utf8');
    const oldCover = new RegExp(`src="(assets/editorial/[^"?]*/${key}-wide-960\\.webp)`).exec(published.read('index.html').toString('utf8'))[1];
    published.copy([oldCover], path.join(scratch, 'theirs'));
    const rows = pictures('windows', { union: seen.union, ink: record.cover?.ink || read(path.join(scratch, 'cover.json')).ink, oldCover: path.join(scratch, 'theirs', oldCover), published: publishedWindows(css), chosen, frames: card.frames });
    for (const [at, row] of Object.entries(rows)) {
      say('frames', `${at} window: published crop leaves ${row.gapWithPublished}, chosen ${row.gap}; size in the card ${row.size.publishedCover} published, ${row.size.newCover} now; largest that fits ${JSON.stringify(row.largestThatFits)}`);
      if (row.gap < .012) wrong.push(`the ${at} window cuts the model off, or nearly (${row.gap})`);
      if (row.size.newCover < row.size.publishedCover * (project.smaller?.share || .97)) wrong.push(`the model is smaller in its ${at} window than the published one`);
    }
    if (wrong.length && !look) { console.error(`Not placed: ${wrong.join('; ')}. See ${path.join(scratch, 'look-*')}`); process.exitCode = 1; return; }
    for (const text of wrong) say('frames', `WOULD NOT BE PLACED: ${text}`);
    const base = P.FRAMES, frames = numbers.map((i) => ({ file: path.join(scratch, 'out/frames', name(i)), to: `${base}/${key}/${name(i)}` }));
    const chunks = seen.chunks.map((_, i) => ({ file: path.join(scratch, 'out/frames', `chunk-${String(i).padStart(3, '0')}.bin`), to: `${base}/chunks/${key}/${String(i).padStart(3, '0')}.bin` }));
    const provenance = path.join(scratch, 'provenance.json'), motion = fs.readFileSync(path.join(path.dirname(P.project(key)), 'card.mjs'));
    fs.writeFileSync(provenance, `${JSON.stringify({ project: key, revision: P.REVISION, what: card.what, renderer: 'Three.js r185 WebGL, the project inspector of the pages (tools/home-models-20261224)', background: '#ffffff',
      motion: `tools/${path.basename(P.HOME)}/projects/${key}/card.mjs`, motionSha256: sha(motion), sourceManifest: project.package.manifest, sourceManifestSha256: manifestSha, camera: drawn.camera,
      cover: (record.cover?.srcset || []).at(-1)?.url, frameCount: card.frames, fps: card.fps || 60, width: 640, height: 427, bytes: seen.bytes, gpu: drawn.gpu, chrome: drawn.chrome }, null, 2)}\n`);
    const placed = [...frames, ...chunks, { file: provenance, to: `${base}/${key}/provenance.json` }];
    place('frames', placed);
    note('frames', { entry: { mode: card.mode, label: caption, width: 640, height: 427, poster: versioned(frames[0].to, frames[0].file), frames: frames.map(({ file, to }) => versioned(to, file)), provenance: `${base}/${key}/provenance.json`, bytes: seen.bytes,
      chunks: seen.chunks.map((chunk, i) => ({ url: versioned(chunks[i].to, chunks[i].file), ...chunk })), chunkVersion: 1, chunkBytes: seen.bytes, fps: card.fps || 60 },
    what: card.what, motionSha256: sha(motion), union: seen.union, zero: seen.zeroSameBytes ? 'the cover, byte for byte' : { drawn: seen.zero, used: 'the cover' }, motion: seen.motion, windows: rows, ...made(drawn) }, [`${base}/${key}/`, `${base}/chunks/${key}/`]);
  },

  async lines() {
    const drawn = await stage('lines');
    if (!fs.existsSync(path.join(scratch, 'cover/1800.webp'))) await DO.cover();
    const { hide, glass, ...settings } = project.lines || {}, seen = pictures('lines', { settings });
    if (!seen.cover.same) throw new Error(`The lines were not drawn over the cover (${JSON.stringify(seen.cover)})`);
    const files = ['.webp', '-600.webp'].map((name) => ({ name, file: path.join(scratch, 'out/lines', `lines${name}`), to: `${P.LINES}/${key}${name}` })), theirs = already('lines', files);
    if (!theirs) place('lines', files);
    const [big, small] = files.map(({ file }) => sha(fs.readFileSync(file)).slice(0, 12)), at = theirs ? theirs.files[0] : files[0].to;
    note('lines', { row: [small, big, ...seen.wipe, `${path.posix.dirname(at)}/`], fit: seen.fit, bytes: files.map(({ file }) => fs.statSync(file).size), ...made(drawn) }, theirs ? [] : files.map((one) => one.to));
    say('lines', `row ${JSON.stringify([small, big, ...seen.wipe])}; ${files.map(({ file }) => fs.statSync(file).size)} bytes; lines lie ${seen.fit.meanDistanceToCoverEdgePx} px from the cover's own edges, outline ${seen.fit.meanSilhouetteDistanceToCoverOutlinePx} px`);
  },

  async arrival() {
    const drawn = await stage('arrival');
    if (!fs.existsSync(path.join(scratch, 'cover/1800.webp'))) await DO.cover();
    const seen = pictures('arrival', {}), files = Array.from({ length: seen.steps }, (_, i) => [1800, 900].map((width) => `${i}-${width}.webp`)).flat().map((name) => ({ name, file: path.join(scratch, 'out/arrival', name), to: `${P.ARRIVAL}/${key}.${seen.tag}/${name}` }));
    if (!seen.cover.same) throw new Error(`The arrival was not drawn over the cover (${JSON.stringify(seen.cover)})`);
    const theirs = already('arrival', files);
    if (!theirs) place('arrival', files);
    const folder = path.posix.dirname(theirs ? theirs.files[0] : files[0].to), date = /^assets\/detail-drawing-(.+?)\//.exec(folder)[1];
    note('arrival', { row: [path.posix.basename(folder).split('.')[1], seen.steps, date], why: project.arrival.why, loose: seen.loose, bytes: seen.bytes, ...made(drawn) }, theirs ? [] : [`${P.ARRIVAL}/${key}.${seen.tag}/`]);
    say('arrival', `${path.posix.basename(folder)}, ${seen.steps} steps, ${JSON.stringify(seen.bytes)} bytes${seen.loose.length ? `; no step names ${seen.loose.join(', ')}` : ''}`);
  },

  async exhibit() {
    const { entry, file, ...rest } = await require('./exhibit.cjs').exhibit({ key, project, source, folder: path.join(scratch, 'exhibit') });
    const theirs = already('exhibit', [{ file, name: '' }]), old = published.json(`${P.ROOM}/index.json`).projects[key], budget = { bytes: old.bytes, triangles: old.triangles, ...project.exhibit?.budget };
    say('exhibit', `${entry.bytes} bytes, ${entry.triangles} triangles of ${rest.sourceTriangles}, ${rest.meshes} meshes (published: ${old.bytes}, ${old.triangles}); heaviest: ${rest.heaviest.slice(0, 5).map(([name, n]) => `${name} ${n}`).join(', ')}`);
    if (!theirs && (entry.bytes > budget.bytes || entry.triangles > budget.triangles)) { console.error(`Not placed: over the exhibit's budget of ${budget.bytes} bytes and ${budget.triangles} triangles. Set exhibit.ratio, parts and leaveOut, or a budget with its reason.`); process.exitCode = 1; return; }
    if (!theirs) place('exhibit', [{ file, to: entry.url }]);
    note('exhibit', { entry, published: { bytes: old.bytes, triangles: old.triangles }, ...rest }, theirs ? [] : [entry.url]);
  },
  async see() { await stage('see'); say('see', `look-exhibit.png: the model left, its exhibit right; their outlines share ${pictures('see', {}).outline} of the area`); },
};

(async () => {
  for (const step of named.length ? named : STEPS) { await DO[step](); if (process.exitCode) break; }
})().catch((error) => { console.error(`${key}: ${error.stack || error}`); process.exitCode = 1; });

// The published crops: a rule at the start of a line is for 601 px and up, an indented one for the phones' rows.
function publishedWindows(css) {
  const rule = new RegExp(`^( *)\\.white-home \\.project-card\\[data-project="${key}"\\] \\{([^}]*)\\}`, 'gm'), result = { wide: { zoom: 1, cx: .5, cy: .5 }, phone: null };
  for (const [, indent, body] of css.matchAll(rule)) {
    const own = Object.fromEntries([...body.matchAll(/--(zoom|cx|cy): ([\d.]+)/g)].map(([, name, value]) => [name, +value]));
    if (own.zoom) result[indent ? 'phone' : 'wide'] = { zoom: 1, cx: .5, cy: .5, ...own };
  }
  return result;
}
