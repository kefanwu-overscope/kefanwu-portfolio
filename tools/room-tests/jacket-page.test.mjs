// The jA/Cket cooling module's page (2026-12-24, project 04): the two charts show the numbers of the text, the validated model never
// stands with one of its two results alone, the temperature is always the heatsink's and never the air's, what the record does not cover
// is not described, no picture is a photograph, and every list of projects has the page at its place.
// Run: node --test tools/room-tests/jacket-page.test.mjs (no browser).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { CHARTS } from '../jacket-page-20261224/charts.mjs';
import { MODEL_RUNS, TEST_READINGS } from '../jacket-page-20261224/data.mjs';

const root = new URL('../../', import.meta.url), text = (file) => readFileSync(new URL(file, root), 'utf8');
const context = vm.createContext({ window: {} });
for (const file of ['project-data.js', 'case-study-data.js', 'case-study-supplements.js', 'case-study-media.js']) vm.runInContext(text(file), context, { filename: file });
const { projectData, caseStudyData, caseStudySupplements, caseStudyMedia } = JSON.parse(JSON.stringify(context.window));
const project = projectData.jacket, page = caseStudyData.jacket, supplement = caseStudySupplements.jacket;
const strings = []; { const walk = (value, at) => { if (typeof value === 'string') strings.push([at, value]); else if (value && typeof value === 'object') for (const key of Object.keys(value)) walk(value[key], `${at}.${key}`); }; walk(project, 'project'); walk(page, 'page'); walk(supplement, 'supplement'); }
const prose = strings.filter(([, value]) => !/^(assets\/|jacket-)/.test(value));
const and = (values) => values.slice(0, -1).join(', ') + ' and ' + values.at(-1), one = (value) => value.toFixed(1);

test('The model chart shows the four runs of the text: what was logged, what was given to the model, measured and both model results', () => {
  assert.equal(MODEL_RUNS.length, 4);
  const record = page.chapters.find((c) => c.id === 'model').detailParagraphs[1], alt = project.gallery[5].alt;
  assert.ok(record.includes(`The highest average core temperatures were ${and(MODEL_RUNS.map((r) => r.measured))}°C.`));
  assert.ok(record.includes(`Before the offsets the model gave ${and(MODEL_RUNS.map((r) => one(r.untuned)))}°C; after them, ${and(MODEL_RUNS.map((r) => one(r.tuned)))}°C.`));
  assert.ok(record.includes(`The model was run at ${and(MODEL_RUNS.map((r) => r.modelW))} W; the logs show about ${and(MODEL_RUNS.filter((r) => r.about).map((r) => r.loggedW))} W in the last two runs.`));
  assert.ok(alt.includes(`logged at 76, 121, about 242 and about 265 W: measured ${and(MODEL_RUNS.map((r) => r.measured))}°C; raw model ${and(MODEL_RUNS.map((r) => one(r.untuned)))}°C; corrected by ${and(MODEL_RUNS.map((r) => r.correction))}°C, it gives ${and(MODEL_RUNS.map((r) => one(r.tuned)))}°C.`));
  for (const r of MODEL_RUNS) assert.equal(one(r.untuned - r.correction), one(r.tuned), 'the raw answer less its correction is the corrected one');
  // The sentence's three limits follow from the runs.
  assert.equal(one(Math.max(...MODEL_RUNS.map((r) => Math.abs(r.tuned - r.measured)))), '3.2');
  assert.equal(one(Math.min(...MODEL_RUNS.map((r) => r.untuned - r.measured))), '1.5');
  assert.equal(Math.round(Math.max(...MODEL_RUNS.map((r) => r.untuned - r.measured))), 27);
  for (const r of MODEL_RUNS) assert.ok(CHARTS['model-before-after-correction.svg'].includes(`measured ${r.measured} °C, raw model ${one(r.untuned)} °C, corrected by ${r.correction} °C: ${one(r.tuned)} °C.`));
});

test('The charts are drawn anew for narrow pages, so that no word in them is under 11 px', () => {
  // The least width each drawing is shown at: 248 px is the picture on a page 320 px wide.
  const least = { wide: 560, middle: 400, narrow: 280, least: 248 };
  for (const [name, drawing] of Object.entries(CHARTS)) for (const [size, width] of Object.entries(least)) {
    const group = drawing.match(new RegExp(`<g class="${size}">([\\s\\S]*?)</g>`))[1], sizes = [...group.matchAll(/font-size="([\d.]+)"/g)].map((m) => Number(m[1]) * width / 640);
    assert.ok(sizes.length > 8 && Math.min(...sizes) >= 11, `${name} ${size}: ${Math.min(...sizes).toFixed(2)} px`);
  }
});

test('Wherever the tuned result stands, the untuned one and the word for the tuning stand in the same text', () => {
  const tuned = prose.filter(([, value]) => /3\.2°C|90\.8/.test(value));
  assert.ok(tuned.length >= 4, String(tuned.length));
  for (const [at, value] of tuned) { assert.match(value, /27°C|117\.8/, `${at}: both results`); assert.match(value, /correct(ion|ed)|offset/, `${at}: how it was tuned`); if (!/detailParagraphs/.test(at)) assert.doesNotMatch(value, /offset/i, at); }
  // The figures for the jacket are never the validated ones.
  for (const [at, value] of prose.filter(([, v]) => /83\.4 CFM|34\.4°C/.test(v))) assert.match(value, /assumed/, at);
  for (const [at, value] of prose.filter(([, v]) => /37\.3 CFM/.test(v))) assert.match(value, /assumed/, at);
});

test('The test curve is the text\'s: 14 readings, one every 30 seconds, of the heatsink\'s surface', () => {
  assert.equal(TEST_READINGS.length, 14); TEST_READINGS.forEach(([minute], i) => assert.equal(minute, i / 2));
  const at = (minute) => TEST_READINGS.find(([m]) => m === minute)[1], low = Math.min(...TEST_READINGS.map(([, v]) => v));
  assert.deepEqual([at(0), at(4), at(5), at(6.5), low], [23, 6.6, 5.2, 5.5, 5.2]);
  assert.ok(TEST_READINGS.filter(([m]) => m >= 4).every(([, v]) => v < 7) && TEST_READINGS.filter(([m]) => m < 4).every(([, v]) => v >= 7), 'below 7 from minute 4');
  assert.equal(Math.round(at(0) - at(6)), 17, '17 degrees at 6 minutes');
  assert.ok(project.gallery[7].alt.includes(`from ${one(at(0))}°C at the start to ${one(at(4))}°C at 4 minutes, a low of ${one(at(5))}°C at 5 minutes and ${one(at(6.5))}°C at 6.5 minutes.`));
  assert.ok(CHARTS['cold-heatsink-temperature.svg'].includes(TEST_READINGS.map(([m, v]) => `${m} min: ${one(v)} °C`).join('; ')));
  for (const [where, value] of prose.filter(([, v]) => /17°C/.test(v) && v !== '17°C')) assert.match(value, /heatsink/, `${where}: whose temperature it is`);
  for (const [where, value] of prose) assert.doesNotMatch(value, /air (?:was|is|came out) (?:cooled|cold)|(?:cold|cooled|outlet) air (?:at|of|to) \d|outlet (?:air )?temperature/i, where);
  assert.ok(prose.some(([, v]) => /goal for the air is still open/.test(v)), 'what was not measured is said');
});

test('The heatsink sentences say what it does; its making is outside the record', () => {
  for (const [where, value] of prose) for (const sentence of value.split(/(?<=[.;])\s+/)) if (/heatsink/i.test(sentence)) {
    assert.doesNotMatch(sentence.replace('machined waterblock', 'waterblock'), /\b(?:machined|milled|made|sawn|cut|bonded|glued|epoxy|adhesive|paste|clamped|screwed|bolted|bought|off-the-shelf)\b/i, `${where}: ${sentence}`);
  }
});

test('Every picture is a render or a drawn chart, is on disk at the size the page is told, and is recorded', () => {
  assert.equal(project.gallery.length, 8); assert.deepEqual(page.chapters.map((c) => c.image), [1, 2, 5, 7]);
  for (const { src, alt } of project.gallery) {
    const media = caseStudyMedia[src]; assert.ok(['cad', 'plot'].includes(media.kind), src); assert.ok(alt.length > 20, src);
    const bytes = readFileSync(new URL(src, root));
    if (src.endsWith('.webp')) { // the size in the file's own header (lossy: VP8, or extended: VP8X)
      const kind = bytes.toString('latin1', 12, 16), size = kind === 'VP8 ' ? [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff] : [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)];
      assert.deepEqual(size, [media.width, media.height], src); assert.ok(!bytes.includes('Exif') && !bytes.includes('EXIF'), `${src}: no camera data`);
    } else assert.match(bytes.toString('utf8', 0, 400), new RegExp(`viewBox="0 0 ${media.width} ${media.height}"|width="${media.width}" height="${media.height}"`), src);
  }
  for (const [name, svg] of Object.entries(CHARTS)) assert.equal(text(`assets/${name.startsWith('model-') ? 'jacket-20270116' : 'jacket-20261224'}/${name}`).replaceAll('\r\n', '\n'), svg, `${name} is what charts.mjs draws`);
  execFileSync(process.execPath, [fileURLToPath(new URL('tools/jacket-page-20261224/provenance.mjs', root)), '--check']);
  const listed = [...JSON.parse(text('assets/jacket-20261224/provenance.json')).pictures.filter(({ name }) => !['model-before-after-tuning.svg', 'thermometer-at-the-outlet.webp'].includes(name)), ...['jacket-20270116', 'jacket-20270118'].flatMap((f) => JSON.parse(text(`assets/${f}/provenance.json`)).pictures)]; // (the two pictures that the new ones took the place of are still published)
  assert.deepEqual(listed.map((p) => p.name).sort(), project.gallery.map((g) => g.src).filter((s) => /^assets\/jacket-(20261224|20270116|20270118)\//.test(s)).map((s) => s.split('/').at(-1)).sort());
  assert.ok(existsSync(new URL('tools/jacket-page-20261224/README.md', root)));
});

test('The page stands at place 04 in every list, with one name', () => {
  const home = text('index.html'), order = [...home.matchAll(/<article class="project-card"[^>]*data-project="(\w+)"/g)].map((m) => m[1]);
  const pages = [...order, 'formlabs', 'ansysCfd']; // (Smelly left the homepage on 2026-12-25, the CFD project the day before: their pages are listed last, without a number)
  assert.equal(order.length, 15); assert.equal(order[3], 'jacket'); assert.deepEqual([page.number, caseStudyData.brakeSim.next, page.next], ['04', 'jacket', 'scanner']);
  const card = /<article class="project-card" id="project-jacket"[\s\S]*?<\/article>/.exec(home)[0];
  assert.ok(card.includes(`<h3><a class="card-open" href="case-study.html?project=jacket">${project.title}</a></h3>`));
  // The card shows the whole product (jacket-card-20270115), the cover the page opens on; ?story=classic and the record keep the module's.
  assert.match(card, /alt="A translucent white jacket worn under a (dark green and )?black backpack, [^"]+"/);
  for (const file of ['case-study.html', 'project-3d.html']) {
    const html = text(file), links = [...html.matchAll(new RegExp(`<a href="${file}\\?project=(\\w+)">([^<]+) →</a>`, 'g'))]; assert.deepEqual(links.map((m) => m[1]), pages, `${file}: links without JavaScript`); assert.equal(links[3][2], project.title);
    const start = /\^\(([\w|]+)\)\$/.exec(html); if (start) assert.deepEqual(start[1].split('|'), pages, `${file}: covers that start early`);
    assert.match(html, /k==="jacket"\?"jacket-20261223\/"/, file); assert.match(html, /fifteen engineering projects/); assert.doesNotMatch(html, /[Ss]ixteen engineering|[Ss]eventeen/);
  }
  assert.deepEqual([...text('sitemap.xml').matchAll(/case-study\.html\?project=(\w+)</g)].map((m) => m[1]), pages);
  // The studio: the list of projects knows the case numbers, and no exhibit stands in the room yet.
  const studio = text('experience.js'), list = (name) => Function(`return ${new RegExp(`const ${name} = (\\[[^\\]]*\\]);`).exec(studio)[1]}`)();
  assert.deepEqual(list('CASE_ORDER'), order); assert.deepEqual(list('UNNUMBERED'), ['formlabs', 'ansysCfd']); assert.deepEqual([...list('PROJECT_ORDER')].sort(), pages.filter((k) => k !== 'jacket').sort());
  assert.match(text('experience.html'), />16 exhibits\. Built to explore\.</); assert.match(text('experience.html'), />View all 15 projects</);
  for (const w of [480, 960, 1200, 1800]) { const file = `assets/editorial/${/home-models-\d{8}/.exec(card)[0]}/jacket-wide-${w}.webp`, hash = createHash('sha256').update(readFileSync(new URL(file, root))).digest('hex').slice(0, 12); assert.ok(card.includes(`${file}?v=${hash} ${w}w`), file); }
});

test('The card and the page draw this project in with lines and frames of its own, at paths that may be cached for good', () => {
  const rules = JSON.parse(text('vercel.json')).headers.map((h) => h.source), forGood = (folder) => assert.ok(rules.some((r) => `/${folder}`.startsWith(r.replace(/:path\*$/, ''))), folder);
  const [small, large, left, right, q10, q90, folder] = JSON.parse(/\n\s*jacket: (\[[^\]]+\])/.exec(text('card-drawing-20261027.js'))[1]); forGood(folder);
  for (const [name, hash] of [['jacket-600.webp', small], ['jacket.webp', large]]) assert.equal(createHash('sha256').update(readFileSync(new URL(folder + name, root))).digest('hex').slice(0, 12), hash, name);
  assert.ok(left < q10 && q10 < q90 && q90 < right);
  for (const manifest of ['manifest-white-20261224.json', 'manifest-detail-white-20261224.json']) { const entry = JSON.parse(text(`assets/exploded/${manifest}`)); assert.ok(entry.projects?.jacket ?? entry.jacket, manifest); }
  for (const f of ['assets/exploded/jacket-20261224/', 'assets/editorial/jacket-20261223/', 'assets/editorial/jacket-20261224/', 'assets/jacket-20261223/', 'assets/jacket-20261224/', 'assets/studio-motion/jacket-20261223/', 'assets/detail-drawing-20261224/']) { assert.ok(existsSync(new URL(f, root)), f); forGood(f); }
});
