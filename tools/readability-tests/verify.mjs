import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

// Run with Node; no browser, network, packages, or writable baseline is needed.
// DOM assertions exercise generated content and interactions, not CSS layout.
const repo = fileURLToPath(new URL('../../', import.meta.url));
const baseline = process.env.READABILITY_BASELINE || '5fa2eb783066dd809ed85a0d79c4605ba1632152';
const files = ['project-data.js', 'case-study-data.js', 'case-study-supplements.js', 'case-study-media.js'];
const read = (name) => readFile(new URL(`../../${name}`, import.meta.url), 'utf8');
const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
const oldSources = Object.fromEntries(files.map(name => [name, git('cat-file', 'blob', `${baseline}:${name}`)]));
const sources = Object.fromEntries(await Promise.all(files.map(async name => [name, await read(name)])));
const renderer = await read('case-study.js');
const bridge = await read('studio-project-bridge.js');
const pages = Object.fromEntries(await Promise.all(['case-study.html', 'project-3d.html'].map(async name => [name, await read(name)])));
const coverPath = renderer.match(/fetch\('(assets\/editorial\/[^']+\.json)(?:\?[^']*)?'/)?.[1];
assert(coverPath, 'Renderer supplies an existing same-origin cover catalog');
const coverCatalog = JSON.parse(await read(coverPath));
const plain = (value) => JSON.parse(JSON.stringify(value));
const normalize = (value) => String(value).replace(/\s+/g, ' ').trim();
const decode = (value) => String(value).replace(/&(?:amp|lt|gt|quot|#39|#\d+|#x[\da-f]+);/gi, entity => {
  const named = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
  if (named[entity]) return named[entity];
  return String.fromCodePoint(entity.startsWith('&#x') ? parseInt(entity.slice(3), 16) : parseInt(entity.slice(2), 10));
});
function data(source) {
  const context = vm.createContext({ window: {} });
  for (const name of files) vm.runInContext(source[name], context, { filename: name });
  return plain(context.window);
}
const original = data(oldSources);
// The site as published before the 2026-12-27 copy change (below): the reading copy it replaced is put back, so that every earlier approved wording is still held
// against what was published then; the new wording is checked with the chapters.
const copyEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20270109-copy.json'));
assert(/^owner approval/.test(copyEdits.status), 'The copy edits cite the owner approval');
// The steering page's subtitle and its third goal, the owner's next approval of 2026-12-27; what stood before them is put back first, in the same way.
const steeringEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20270110-steering.json'));
assert(/^owner approval/.test(steeringEdits.status), 'The steering edits cite the owner approval');
// AURA's tested payload, the owner's decision of 2026-12-27 (aura-20270113), the newest: put back first of all.
const payloadEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20270113-aura.json'));
assert(/^owner approval/.test(payloadEdits.status), 'The AURA edits cite the owner approval');
// Steering and jA/Cket in the order of their tours, and what took the steering's free play out (owner's "按这个改", 2026-12-27; order-20270115), the newest: undone
// before all others. Where a page shows its chapters in another order than the archive's, they are compared by the archive's (the order itself is checked here).
const orderEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20270115-order.json'));
assert(/^owner approval/.test(orderEdits.status), 'The order edits cite the owner approval');
const archiveOrder = (site) => {
  for (const [key, order] of Object.entries(orderEdits.order)) {
    const { chapters } = site.caseStudyData[key], archive = original.caseStudyData[key].chapters.map(({ id }) => id);
    assert.deepEqual(chapters.map(({ id }) => id), order, `${key}: the page's own order of chapters`); assert.deepEqual([...order].sort(), [...archive].sort(), `${key}: the same chapters`);
    site.caseStudyData[key].chapters = archive.map((id) => chapters.find((chapter) => chapter.id === id));
  }
  return site;
};
const published = archiveOrder(data(sources));
// The steering's printed lower bearing cage, one line beside the upper cage's (cage-20270207, the owner's fact of 2027-01-02), the newest: taken out first.
const cageEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20270207-cage.json'));
assert(/^owner fact/.test(cageEdits.status), 'The printed cage cites the owner');
for (const { path, from, value, add } of cageEdits.edits) {
  const list = path.slice(0, -1).reduce((node, key) => node?.[key], published), at = path.at(-1);
  if (!add) { assert(path[1] === 'steering' && at === 'value' && !path.includes('detailParagraphs')); assert.equal(list?.[at], value, `The sentence is on the page: ${path.join('.')}`); list[at] = from; continue; }
  assert(add && path[1] === 'steering' && path.at(-2) === 'items' && !path.includes('detailParagraphs'), `The cage's line is one more item of the steering's record: ${path.join('.')}`);
  assert.deepEqual(list?.[at], value, `The line is on the page: ${path.join('.')}`); list.splice(at, 1);
}
// jA/Cket's picture of the thermometer, drawn again in the tour's yellow and black (jacket-20270118), undone next.
const thermometerEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20270118-thermometer.json'));
assert(/^owner approval/.test(thermometerEdits.status), 'The new picture cites the owner approval');
for (const { path, from, value } of thermometerEdits.edits) {
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], published), at = path.at(-1);
  assert(path[1] === 'jacket' && at === 'src', `Only a picture's path changes: ${path.join('.')}`); assert.equal(parent?.[at], value, `The new picture is on the page: ${path.join('.')}`);
  parent[at] = from;
}
const swapThermometer = (site, from, to) => { const list = site.caseStudyMedia; assert.deepEqual(plain(list[from]), thermometerEdits.media.size); assert.equal(list[to], undefined); list[to] = list[from]; delete list[from]; };
swapThermometer(published, thermometerEdits.media.value, thermometerEdits.media.from);
// The opening lines, three pages' reading copy, and the steering's and the brake's corrected facts (copy-20270118, the owner's approval of 2026-12-28), the newest:
// undone before all others, the last first.
const plainEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20270118-copy.json'));
assert(/^owner approval/.test(plainEdits.status), 'The plain-words edits cite the owner approval');
for (const { path, from, value, add } of [...plainEdits.edits, ...plainEdits.reading, ...plainEdits.titles].reverse()) {
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], published), at = path.at(-1);
  assert(!path.includes('detailParagraphs'), `Plain-words edit stays out of the archives: ${path.join('.')}`);
  assert.deepEqual(parent?.[at], value, `The approved wording is on the page: ${path.join('.')}`);
  if (add && !Array.isArray(parent)) delete parent[at]; else if (add) { assert(at === parent.length - 1, `Addition is the last entry: ${path.join('.')}`); parent.pop(); } else parent[at] = plain(from);
}
// The Mk.7 seat's side load (seat-20270117, the owner's decision of 2026-12-28), undone next.
const sideEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20270117-seat.json'));
assert(/^owner approval/.test(sideEdits.status), 'The side-load edits cite the owner approval');
for (const { path, from, value, add } of [...sideEdits.edits, ...sideEdits.reading].reverse()) {
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], published), at = path.at(-1);
  assert(path[1] === 'seat' && !path.includes('detailParagraphs'), `Side-load edit stays with the seat and out of the archives: ${path.join('.')}`);
  assert.deepEqual(parent?.[at], value, `The approved wording is on the page: ${path.join('.')}`);
  if (add) { assert(at === parent.length - 1, `Addition is the last entry: ${path.join('.')}`); parent.pop(); } else parent[at] = plain(from);
}
// The Javelin's first prototype and jA/Cket's corrected model (fixes-20270116, the owner's requests of 2026-12-27 and 2026-12-28), undone next.
const lastEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20270116-fixes.json'));
assert(/^owner request/.test(lastEdits.status), 'The last fixes cite the owner request');
for (const { path, from, value, add } of [...lastEdits.edits, ...lastEdits.reading].reverse()) {
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], published), at = path.at(-1);
  assert(['javelin', 'jacket'].includes(path[1]) && !path.includes('detailParagraphs'), `Last fix stays with its page and out of the archives: ${path.join('.')}`);
  assert.deepEqual(parent?.[at], value, `The approved wording is on the page: ${path.join('.')}`);
  if (add) { assert(at === parent.length - 1, `Addition is the last entry: ${path.join('.')}`); parent.pop(); } else parent[at] = plain(from);
}
const swapMedia = (site, from, to) => { assert.deepEqual(site.caseStudyMedia[from], lastEdits.media.size); assert.equal(site.caseStudyMedia[to], undefined); site.caseStudyMedia[to] = site.caseStudyMedia[from]; delete site.caseStudyMedia[from]; };
swapMedia(published, lastEdits.media.value, lastEdits.media.from);
for (const { path, from, value, add } of [...orderEdits.edits, ...orderEdits.reading, ...orderEdits.titles, ...orderEdits.labels]) {
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], published), at = path.at(-1);
  assert(['steering', 'jacket'].includes(path[1]) && !path.includes('detailParagraphs'), `Order edit stays with its page and out of the archives: ${path.join('.')}`);
  assert.deepEqual(parent?.[at], value, `The approved wording is on the page: ${path.join('.')}`);
  if (add) { assert(path.at(-2) === 'sections' && at === parent.length - 1, `Order addition is a new last section: ${path.join('.')}`); parent.pop(); continue; }
  parent[at] = plain(from);
}
// Tolerances on three pages (tolerances-20270115, the owner's facts and approval of 2026-12-27), newer than the edits below: put back before them.
const toleranceEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20270115-tolerances.json'));
assert(/^owner approval/.test(toleranceEdits.status), 'The tolerance edits cite the owner approval');
for (const { path, from, value } of [...toleranceEdits.edits, ...toleranceEdits.reading]) {
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], published), at = path.at(-1);
  assert(['brakeSim', 'scanner', 'pool'].includes(path[1]) && !path.includes('detailParagraphs'), `Tolerance edit stays with its pages and out of the archives: ${path.join('.')}`);
  assert.deepEqual(parent?.[at], value, `The approved wording is on the page: ${path.join('.')}`);
  parent[at] = plain(from);
}
for (const { path, from, value } of [...payloadEdits.edits, ...payloadEdits.reading, ...payloadEdits.archive]) {
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], published), at = path.at(-1);
  assert(path[1] === 'aura' && path.includes('detailParagraphs') === payloadEdits.archive.some((edit) => edit.path === path), `AURA edit stays with its page: ${path.join('.')}`);
  assert.deepEqual(parent?.[at], value, `The approved wording is on the page: ${path.join('.')}`);
  parent[at] = plain(from);
}
// The Mk.7 steering's 10 degrees came after approximately 40 km, the owner's own words of 2026-12-27; undone before the edits that came before it.
const distanceEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20270112-steering.json'));
assert(/^owner approval/.test(distanceEdits.status), 'The distance edit cites the owner approval');
for (const { path, from, value } of [...distanceEdits.reading, ...steeringEdits.edits, ...steeringEdits.reading]) {
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], published), at = path.at(-1);
  assert(path[1] === 'steering' && !path.includes('detailParagraphs'), `Steering edit stays with the page and out of the archives: ${path.join('.')}`);
  assert.deepEqual(parent?.[at], value, `The approved wording is on the page: ${path.join('.')}`);
  parent[at] = plain(from);
}
for (const { path, from } of [...copyEdits.reading, ...copyEdits.titles]) {
  assert(path[0] === 'caseStudyData' && path[2] === 'chapters' && path.length === 5 && ['paragraphs', 'title'].includes(path[4]), `Copy change is a chapter's reading copy or title: ${path.join('.')}`);
  path.slice(0, -1).reduce((node, key) => node?.[key], published)[path.at(-1)] = plain(from);
}
for (const { path, from, add } of copyEdits.edits) if (!add) path.slice(0, -1).reduce((node, key) => node?.[key], published)[path.at(-1)] = plain(from);
// Owner-approved content edits since the baseline (2026-10-22): first-screen My role / Result / Status
// summaries, card-matching project names, AURA title, Mk.7 seat role, Vine design-pressure wording and
// lineFollower attribution. Edits never touch chapter archives and only replace existing baseline fields.
const approvedEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261022.json'));
for (const { path, value } of approvedEdits.edits) {
  assert(!path.includes('chapters'), `Approved edits never touch chapter archives: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original);
  // A new caseStudyData.<key>.recordNote is the one approved addition.
  assert(parent && (Object.hasOwn(parent, path.at(-1)) || (path.length === 3 && path[0] === 'caseStudyData' && path[2] === 'recordNote')), `Approved edit path exists in the baseline: ${path.join('.')}`);
  parent[path.at(-1)] = plain(value);
}
// Archive corrections replace single baseline chapter sentences that contradict a 2026-10-22 owner fact
// (Mk.7 seat authorship and unconfirmed material/process; lineFollower as an individual project, an owner fact
// that the owner revised on 2026-11-20: lineFollower is a two-person team project; see approved-edits-20261120.json).
// Each names the exact baseline sentence it replaces and a reason; every other archive sentence stays verbatim.
for (const { path, from, value, reason } of approvedEdits.archiveCorrections || []) {
  assert(path.length === 6 && path[0] === 'caseStudyData' && path[2] === 'chapters' && path[4] === 'paragraphs'
    && Number.isInteger(path[3]) && Number.isInteger(path[5]), `Archive correction targets one chapter paragraph: ${path.join('.')}`);
  assert(typeof reason === 'string' && reason.includes('Owner fact'), `Archive correction cites an owner fact: ${path.join('.')}`);
  const paragraphs = path.slice(0, 5).reduce((node, key) => node?.[key], original);
  assert(Array.isArray(paragraphs) && paragraphs[path[5]] === from, `Archive correction replaces the exact baseline sentence: ${path.join('.')}`);
  assert(typeof value === 'string' && value.trim() && value !== from, `Archive correction supplies replacement text: ${path.join('.')}`);
  paragraphs[path[5]] = value;
}
// 2026-11-20 site refresh, copy track: verified Google Drive additions and two corrections (MT-12, PL-9),
// applied after the 2026-10-22 edits. "add" entries may create a new array element (at the end) or a new
// object key; all other entries replace an existing value. Chapter archives never appear here; chapters that
// received verified reading-copy additions are listed in expandedChapters with a reading-length cap.
const refreshEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261120.json'));
for (const { path, value, add } of refreshEdits.edits) {
  assert(!path.includes('chapters'), `Refresh edits never touch chapters: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original);
  const key = path.at(-1);
  assert(parent && typeof parent === 'object', `Refresh edit parent exists: ${path.join('.')}`);
  if (add) assert(Array.isArray(parent) ? key === parent.length : !Object.hasOwn(parent, key), `Refresh addition is new: ${path.join('.')}`);
  else assert(Object.hasOwn(parent, key), `Refresh edit path exists: ${path.join('.')}`);
  parent[key] = plain(value);
}
// 2026-12-05 vine robot tour v2: the owner chose the saved reinforcement study's FEA numbers (1.475 mm, 119.5 MPa)
// over an earlier, unsaved run's; the vineRobot sentences, gallery entries and media sizes that state them (never
// detailParagraphs). Each replaces the exact baseline value it names; "add" entries are new media keys.
const vineFeaEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261205.json'));
assert(/^owner decision/.test(vineFeaEdits.status), 'The vine FEA edits cite the owner decision');
for (const { path, from, value, add } of vineFeaEdits.edits) {
  assert(!path.includes('detailParagraphs') && !path.includes('chapters'), `Vine FEA edit stays out of the chapter archives: ${path.join('.')}`);
  assert(path[1] === 'vineRobot' || (path[0] === 'caseStudyMedia' && add), `Vine FEA edit is vineRobot's own or a new media entry: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original);
  if (add) assert(parent && !Object.hasOwn(parent, path.at(-1)), `Vine FEA addition is new: ${path.join('.')}`);
  else assert(parent && JSON.stringify(parent[path.at(-1)]) === JSON.stringify(from), `Vine FEA edit replaces the exact baseline value: ${path.join('.')}`);
  parent[path.at(-1)] = plain(value);
}
// 2026-12-15 steering tour v3: the second chapter's captions (How it was made; named Fabrication since navigator-20261215), a new steering supplement section
// at the end of the sections (never detailParagraphs or chapters; the owner asked for the animations, the wording is
// agent judgement). "add" entries only: each creates the next array element or a new key.
const madeEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261215.json'));
assert(/^owner request/.test(madeEdits.status), 'The steering making edits cite the owner request');
for (const { path, value, add } of madeEdits.edits) {
  assert(add && !path.includes('detailParagraphs') && !path.includes('chapters'), `Steering making edit is an addition outside the chapter archives: ${path.join('.')}`);
  assert(path[0] === 'caseStudySupplements' && path[1] === 'steering', `Steering making edit is steering's supplement: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  assert(parent && (Array.isArray(parent) ? key === parent.length : !Object.hasOwn(parent, key)), `Steering making addition is new: ${path.join('.')}`);
  parent[key] = plain(value);
}
// 2026-12-15 steering fatigue beat: the beat's captions (the ±100 N·m load case, the cross screws' estimated life,
// the plain shaft section), a new steering supplement section after the Fabrication one (never detailParagraphs or
// chapters; the owner asked for the beat and gave its facts, the wording is agent judgement). Additions only.
const fatigueEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261215-fatigue.json'));
assert(/^owner request/.test(fatigueEdits.status), 'The steering fatigue edits cite the owner request');
for (const { path, value, add } of fatigueEdits.edits) {
  assert(add && !path.includes('detailParagraphs') && !path.includes('chapters'), `Steering fatigue edit is an addition outside the chapter archives: ${path.join('.')}`);
  assert(path[0] === 'caseStudySupplements' && path[1] === 'steering', `Steering fatigue edit is steering's supplement: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  assert(parent && (Array.isArray(parent) ? key === parent.length : !Object.hasOwn(parent, key)), `Steering fatigue addition is new: ${path.join('.')}`);
  parent[key] = plain(value);
}
// 2026-12-23 vine robot's new tour: how two of its fabric bodies were made, a new supplement section after the others (never
// detailParagraphs or chapters; the owner described the making, the wording is agent judgement). Additions only.
const vineMadeEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261223-vine.json'));
assert(/^owner request/.test(vineMadeEdits.status), 'The vine making edits cite the owner request');
for (const { path, value, add } of vineMadeEdits.edits) {
  assert(add && path[0] === 'caseStudySupplements' && path[1] === 'vineRobot' && path[2] === 'sections' && path.length === 4, `Vine making edit is a new section of its own supplement: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  assert(Array.isArray(parent) && key === parent.length, `Vine making addition is new: ${path.join('.')}`);
  parent[key] = plain(value);
}
// 2026-12-24 vine robot's new tour: the black strip every body is wound in by, a new last point of the page's outlet and drivetrain list (never
// detailParagraphs or chapters; the owner described it, the wording is agent judgement). An addition only.
const vineStripEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261224-vine.json'));
assert(/^owner request/.test(vineStripEdits.status), 'The vine strip edit cites the owner request');
for (const { path, value, add } of vineStripEdits.edits) {
  assert(add && path[0] === 'projectData' && path[1] === 'vineRobot' && path[2] === 'details' && path[4] === 'points' && path.length === 6, `Vine strip edit is a new point of a details list: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  assert(Array.isArray(parent) && key === parent.length, `Vine strip addition is new: ${path.join('.')}`);
  parent[key] = plain(value);
}
// polish-20261222, CFD pictures: chapters 01, 02 and 04 change picture (and 02, 04 their caption), the two chat-window
// screenshots leave the gallery and the media sizes, and the crop of one of them joins. A chapter's picture fields
// only, never its text; each edit names the exact baseline value it replaces or removes, "add" entries are new.
const cfdEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261222-cfd.json'));
assert(/^owner approval/.test(cfdEdits.status), 'The CFD picture edits cite the owner approval');
for (const { path, from, value, add, remove } of cfdEdits.edits) {
  const scope = path[0] === 'caseStudyMedia' ? path.length === 2 && path[1].startsWith('assets/ansys-cfd-')
    : path[1] === 'ansysCfd' && (path[2] === 'gallery' || (path[2] === 'chapters' && path.length === 5 && ['image', 'evidence', 'note'].includes(path[4])));
  assert(scope, `CFD picture edit stays with the CFD pictures: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  if (add) assert(parent && !Object.hasOwn(parent, key), `CFD picture addition is new: ${path.join('.')}`);
  else assert(parent && JSON.stringify(parent[key]) === JSON.stringify(from), `CFD picture edit replaces the exact baseline value: ${path.join('.')}`);
  if (!remove) parent[key] = plain(value);
  else if (Array.isArray(parent)) { assert.equal(key, parent.length - 1, 'Only the last picture leaves a gallery, so no index moves'); parent.pop(); }
  else delete parent[key];
}
// guides-20261222, result figures: five results open with their figure, which the page sets large (the row's third
// entry names it). Result rows only; each edit names the exact baseline row it replaces.
const resultEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261222-results.json'));
assert(/^owner approval/.test(resultEdits.status), 'The result edits cite the owner approval');
assert.deepEqual(resultEdits.edits.map(({ path }) => path[1]).sort(), ['aura', 'brakeSim', 'lineFollower', 'scanner', 'steering'], 'Five projects lead with a number');
for (const { path, from, value } of resultEdits.edits) {
  assert(path.length === 4 && path[0] === 'caseStudyData' && path[2] === 'summary' && path[3] === 1 && from[0] === 'Result', `Result edit stays with a Result row: ${path.join('.')}`);
  const rows = original.caseStudyData[path[1]].summary;
  assert.equal(JSON.stringify(rows[1]), JSON.stringify(from), `Result edit replaces the exact baseline row: ${path.join('.')}`);
  assert(value.length === 3 && value[0] === 'Result' && value[1].startsWith(`${value[2]} `), `The figure opens its sentence: ${path.join('.')}`);
  rows[1] = plain(value);
}
// 2026-12-24 the AURA module's tour: its second chapter's captions, a new supplement section after the existing ones (never detailParagraphs or chapters;
// the owner asked for the tour, the wording is agent judgement). Additions only.
const auraEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261224-aura.json'));
assert(/^owner request/.test(auraEdits.status), 'The AURA edits cite the owner request');
for (const { path, value, add } of auraEdits.edits) {
  assert(add && path[0] === 'caseStudySupplements' && path[1] === 'aura' && !path.includes('detailParagraphs'), `AURA edit is an addition to its supplement: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  assert(Array.isArray(parent) && key === parent.length, `AURA addition is new: ${path.join('.')}`);
  parent[key] = plain(value);
}
// 2026-12-24 the Mk.7 seat's tour: two sentences that now name the two making steps, and one new supplement section, "Fabrication" (never the chapters).
const seatEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261224-seat.json'));
assert(/^owner request/.test(seatEdits.status), 'The seat edits cite the owner request');
for (const { path, from, value, add } of seatEdits.edits) {
  assert(path[1] === 'seat' && !path.includes('chapters') && !path.includes('detailParagraphs'), `Seat edit stays with the seat and out of the chapter archives: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  if (add) { assert(Array.isArray(parent) && path.at(-2) === 'sections' && key === parent.length, `Seat addition is a new last section: ${path.join('.')}`); parent.push(plain(value)); continue; }
  assert(parent && JSON.stringify(parent[key]) === JSON.stringify(from), `Seat edit replaces the exact baseline value: ${path.join('.')}`);
  parent[key] = plain(value);
}
// 2026-12-24 the Mk.7 seat's analysis and its two years of use: the check row, the status row, the analysis picture's captions and the sentences that said there
// was no numerical result. Each names the exact value it replaces; of the chapters only a picture's note.
const seatFeaEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261224-seat-fea.json'));
assert(/^owner request/.test(seatFeaEdits.status), 'The seat analysis edits cite the owner request');
for (const { path, from, value } of seatFeaEdits.edits) {
  assert(path[1] === 'seat' && !path.includes('detailParagraphs') && (!path.includes('chapters') || path.at(-1) === 'note'), `Seat analysis edit stays with the seat and out of the chapter archives: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  assert(parent && JSON.stringify(parent[key]) === JSON.stringify(from), `Seat analysis edit replaces the exact baseline value: ${path.join('.')}`);
  parent[key] = plain(value);
}
// 2026-12-25 the carbon seat's status (owner request): ready to implement on Mk.8, in the status row, the project record and the review's reading copy. Each names the exact
// value it replaces; the archive keeps its words.
const carbonStatusEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261225-carbon-status.json'));
assert(/^owner request/.test(carbonStatusEdits.status), 'The carbon seat status edits cite the owner request');
for (const { path, from, value } of carbonStatusEdits.edits) {
  assert(path[1] === 'carbonSeat' && !path.includes('detailParagraphs'), `Carbon status edit stays with the seat and out of the archive: ${path.join('.')}`);
  // (the baseline has the archive in a chapter's place: its reading copy is held to the edit itself)
  if (path[2] === 'chapters') { assert(path[4] === 'paragraphs' && path.slice(1).reduce((node, key) => node?.[key], published[path[0]]) === value, `Carbon status reading copy says what the edit says: ${path.join('.')}`); continue; }
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  assert(parent && JSON.stringify(parent[key]) === JSON.stringify(from), `Carbon status edit replaces the exact baseline value: ${path.join('.')}`);
  parent[key] = plain(value);
}
// 2026-12-25 the line follower's two generations (owner's words): the second car much lighter, 284 g and 33.6% before its tail wing, the wing solid PETG and ballast only,
// and what its tour quotes. Each names the exact value it replaces, or is a new last item; the archive keeps its words.
const lineEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261227-line-follower.json'));
assert(/^owner request/.test(lineEdits.status), 'The line follower edits cite the owner request');
for (const { path, from, value, add } of lineEdits.edits) {
  assert(path[1] === 'lineFollower' && !path.includes('detailParagraphs'), `Line follower edit stays with the project and out of the archive: ${path.join('.')}`);
  if (path[2] === 'chapters') { assert(path[4] === 'paragraphs' && path.slice(1).reduce((node, key) => node?.[key], published[path[0]]) === value, `Line follower reading copy says what the edit says: ${path.join('.')}`); continue; }
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  if (add) { assert(Array.isArray(parent) && key === parent.length, `Line follower addition is a new last item: ${path.join('.')}`); parent.push(plain(value)); continue; }
  assert(parent && JSON.stringify(parent[key]) === JSON.stringify(from), `Line follower edit replaces the exact baseline value: ${path.join('.')}`);
  parent[key] = plain(value);
}
// 2026-12-25 Pool Sniper (owner's words): both plates, the bent top, the cue and its base as they were made, what the rack does after a shot, and what its tour quotes.
// Each names the exact value it replaces, or is a new last item; the archive keeps its words.
const poolEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261229-pool.json'));
assert(/^owner request/.test(poolEdits.status), 'The Pool Sniper edits cite the owner request');
for (const { path, from, value, add } of poolEdits.edits) {
  assert(path[1] === 'pool' && !path.includes('detailParagraphs') && !path.includes('chapters'), `Pool Sniper edit stays with the project and out of the archive: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  if (add) { assert(Array.isArray(parent) && key === parent.length, `Pool Sniper addition is a new last item: ${path.join('.')}`); parent.push(plain(value)); continue; }
  assert(parent && JSON.stringify(parent[key]) === JSON.stringify(from), `Pool Sniper edit replaces the exact baseline value: ${path.join('.')}`);
  parent[key] = plain(value);
}
// 2026-12-25 the guitar's tour (owner's answers): the ways for the wires in the order they were cut and drilled, sealer and spray cans, their own templates, and what the tour
// quotes, two new supplement sections. Each names the exact value it replaces, or is a new last item; the archive keeps its words.
const guitarEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261229-telecaster.json'));
assert(/^owner request/.test(guitarEdits.status), 'The guitar edits cite the owner request');
// The owner's corrections after both tours were live come on top of these (below); a reading copy they changed again is held against their words, not these.
const fixEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261230-tour-fixes.json')), fixed = new Set(fixEdits.edits.map(({ path }) => path.join('.')));
for (const { path, from, value, add } of guitarEdits.edits) {
  assert(path[1] === 'telecaster' && !path.includes('detailParagraphs'), `Guitar edit stays with the project and out of the archive: ${path.join('.')}`);
  if (path[2] === 'chapters') { assert(['paragraphs', 'title'].includes(path[4]) && (fixed.has(path.join('.')) || path.slice(1).reduce((node, key) => node?.[key], published[path[0]]) === value), `Guitar reading copy says what the edit says: ${path.join('.')}`); continue; }
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  if (add) { assert(Array.isArray(parent) && key === parent.length, `Guitar addition is a new last item: ${path.join('.')}`); parent.push(plain(value)); continue; }
  assert(parent && JSON.stringify(parent[key]) === JSON.stringify(from), `Guitar edit replaces the exact baseline value: ${path.join('.')}`);
  parent[key] = plain(value);
}
// 2026-12-25 the owner's corrections of both tours: no test-fit prototypes, the cue's text without its free end, the guitar's inner wire holes drilled before the glue-up.
// Each names the exact value it replaces (a whole list where an entry goes or comes in its middle); the archive keeps its words.
assert(/^owner request/.test(fixEdits.status), 'The corrections cite the owner request');
for (const { path, from, value } of fixEdits.edits) {
  assert(['pool', 'telecaster'].includes(path[1]) && !path.includes('detailParagraphs'), `Correction stays with the two projects and out of the archive: ${path.join('.')}`);
  if (path[2] === 'chapters') { assert(path[4] === 'paragraphs' && path.slice(1).reduce((node, key) => node?.[key], published[path[0]]) === value, `Corrected reading copy says what the edit says: ${path.join('.')}`); continue; }
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  assert(parent && JSON.stringify(parent[key]) === JSON.stringify(from), `Correction replaces the exact baseline value: ${path.join('.')}`);
  parent[key] = plain(value);
}
// 2026-12-24 the seventeenth project, jA/Cket (jacket-20261224): the baseline has no record of it, so the whole project joins
// it here, after the brake: project record, case study, supplement and media sizes. Its archive and its reading copy are pinned by
// the file from this date on, as the other sixteen are by the baseline commit. Nothing of another project may stand in it.
const addition = JSON.parse(await read('tools/readability-tests/approved-additions-20261224-jacket.json'));
assert(/^owner request/.test(addition.status), 'The new project cites the owner request');
for (const name of ['projectData', 'caseStudyData', 'caseStudySupplements']) {
  assert(!Object.hasOwn(original[name], addition.key), `${name}: the project is new`);
  const { [addition.key]: unused, ...others } = original[name];
  original[name] = Object.fromEntries(Object.entries(others).flatMap(entry => (entry[0] === addition.after ? [entry, [addition.key, plain(addition[name])]] : [entry])));
  if (!Object.hasOwn(original[name], addition.key)) original[name][addition.key] = plain(addition[name]); // (a project may have no supplement)
}
for (const [name, value] of Object.entries(addition.caseStudyMedia)) {
  assert(/^assets\/(editorial\/)?jacket-20261\d{3}\//.test(name) && !Object.hasOwn(original.caseStudyMedia, name), `Media entry is the new project's own: ${name}`);
  original.caseStudyMedia[name] = plain(value);
}
const newReading = new Map(original.caseStudyData[addition.key].chapters.map(chapter => { const reading = chapter.reading; delete chapter.reading; return [chapter.id, reading]; }));
// 2026-12-24 the carbon seat's tour: one sentence of the record note, and one new supplement section, "Fabrication" (never detailParagraphs;
// one sentence of a chapter's reading copy is checked below).
const carbonEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261224-carbonSeat.json'));
assert(/^owner request/.test(carbonEdits.status), 'The carbon seat edits cite the owner request');
for (const { path, from, value, add } of carbonEdits.edits) {
  assert(path[1] === 'carbonSeat' && !path.includes('chapters') && !path.includes('detailParagraphs'), `Carbon seat edit stays with the carbon seat and out of the chapter archives: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  if (add) { assert(Array.isArray(parent) && path.at(-2) === 'sections' && key === parent.length, `Carbon seat addition is a new last section: ${path.join('.')}`); parent.push(plain(value)); continue; }
  assert(parent && JSON.stringify(parent[key]) === JSON.stringify(from), `Carbon seat edit replaces the exact baseline value: ${path.join('.')}`);
  parent[key] = plain(value);
}
// 2026-12-27 the material tests' tour: the cover's description, the load cell's name as on its label, and one new supplement section, "Specimens to the
// end of the tests" (never the chapters' text or detailParagraphs).
const materialEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261227-materialTest.json'));
assert(/^owner request/.test(materialEdits.status), 'The material tests edits cite the owner request');
for (const { path, from, value, add } of materialEdits.edits) {
  assert(path[1] === 'materialTest' && !path.includes('chapters') && !path.includes('detailParagraphs'), `Material tests edit stays with the material tests and out of the chapter archives: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  if (add) { assert(Array.isArray(parent) && path.at(-2) === 'sections' && key === parent.length, `Material tests addition is a new last section: ${path.join('.')}`); parent.push(plain(value)); continue; }
  assert(parent && JSON.stringify(parent[key]) === JSON.stringify(from), `Material tests edit replaces the exact baseline value: ${path.join('.')}`);
  parent[key] = plain(value);
}
// 2026-12-24 the Javelin's tour: what has and has not been done yet (the motors spun on a stand, nothing flown), and one new supplement
// section, "Bench test" (never detailParagraphs; one sentence of a chapter's reading copy is checked below).
const javelinEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261224-javelin.json'));
assert(/^owner request/.test(javelinEdits.status), 'The Javelin edits cite the owner request');
for (const { path, from, value, add } of javelinEdits.edits) {
  assert(path[1] === 'javelin' && !path.includes('chapters') && !path.includes('detailParagraphs'), `Javelin edit stays with the Javelin and out of the chapter archives: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  if (add) { assert(Array.isArray(parent) && path.at(-2) === 'sections' && key === parent.length, `Javelin addition is a new last section: ${path.join('.')}`); parent.push(plain(value)); continue; }
  assert(parent && JSON.stringify(parent[key]) === JSON.stringify(from), `Javelin edit replaces the exact baseline value: ${path.join('.')}`);
  parent[key] = plain(value);
}
// 2026-12-24 the scanner's tour: the copper foil is around the electronics box, not inside it; the cover's text names the acrylic plates and the
// red stop cap; one hardware item gives the frame's material (the owner's facts of 2026-12-23); the circuit is the owner's design, with one mini
// breadboard for each stepper driver (2026-12-24). Never detailParagraphs.
const scannerEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261224-scanner.json'));
assert(/^owner request/.test(scannerEdits.status), 'The scanner edits cite the owner request');
for (const { path, from, value, add, insert, part } of scannerEdits.edits) {
  assert(path[1] === 'scanner' && !path.includes('detailParagraphs'), `Scanner edit stays with the scanner and out of the archives: ${path.join('.')}`);
  // (a chapter's reading copy is not the archive: its archive, detailParagraphs, is compared with the baseline below)
  if (path[2] === 'chapters') { assert(path[4] === 'paragraphs' && path.slice(1).reduce((node, key) => node?.[key], published[path[0]]) === value, `Scanner reading copy says what the edit says: ${path.join('.')}`); continue; }
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  // (an item put in between moves those after it one on; a "part" edit names the words it changes, once in their text)
  if (insert) { assert(Array.isArray(parent) && key < parent.length && !parent.some(({ id }) => id === value.id), `Scanner item is new: ${path.join('.')}`); parent.splice(key, 0, plain(value)); continue; }
  if (part) { assert.equal(parent?.[key]?.split(from).length, 2, `Scanner edit finds its words once: ${path.join('.')}`); parent[key] = parent[key].replace(from, () => value); continue; }
  if (add) assert(Array.isArray(parent) && key === parent.length, `Scanner addition is new: ${path.join('.')}`);
  else assert(parent && JSON.stringify(parent[key]) === JSON.stringify(from), `Scanner edit replaces the exact baseline value: ${path.join('.')}`);
  parent[key] = plain(value);
}
// 2026-12-24 the brake rotor's tour: the rotor has been cut and ground (sentences that called it a next step), and two new supplement
// sections, its versions and its making (never detailParagraphs; two sentences of the chapters' reading copy are checked below).
const brakeEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261224-brake.json'));
assert(/^owner request/.test(brakeEdits.status), 'The brake edits cite the owner request');
for (const { path, from, value, insert } of brakeEdits.edits) {
  assert(path[1] === 'brakeSim' && !path.includes('chapters') && !path.includes('detailParagraphs'), `Brake edit stays with the brake and out of the chapter archives: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  if (insert) { assert(Array.isArray(parent) && path.at(-2) === 'sections' && key < parent.length, `Brake addition is a section before an existing one: ${path.join('.')}`); parent.splice(key, 0, plain(value)); continue; }
  assert(parent && JSON.stringify(parent[key]) === JSON.stringify(from), `Brake edit replaces the exact baseline value: ${path.join('.')}`);
  parent[key] = plain(value);
}
// 2026-12-25 the scanner was built in two weeks, not one (the owner's correction of 2026-12-24): that word alone, wherever the page said it. It stands
// once in the archive too, so this is the one list here that may name detailParagraphs; every edit is checked to change nothing but the duration.
const weekEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261225-scanner-weeks.json'));
assert(/^owner correction/.test(weekEdits.status), 'The scanner duration edits cite the owner correction');
for (const { path, from, value, archive } of weekEdits.edits) {
  assert(path[1] === 'scanner' && from !== value && from.replace(/one-week/i, 'two-week').replace('in one week', 'in two weeks').toLowerCase() === value.toLowerCase(), `Only the scanner's duration changes: ${path.join('.')}`);
  assert.equal(path.slice(1).reduce((node, key) => node?.[key], published[path[0]]), value, `The page says two weeks: ${path.join('.')}`);
  if (path[2] === 'chapters' && !archive) { assert.equal(path[4], 'paragraphs', 'Scanner reading copy'); continue; }
  assert.equal(Boolean(archive), path[4] === 'detailParagraphs', `An archive edit says so: ${path.join('.')}`);
  // (the baseline keeps a chapter's archive as its paragraphs)
  const at = archive ? path.map((key) => (key === 'detailParagraphs' ? 'paragraphs' : key)) : path, parent = at.slice(0, -1).reduce((node, key) => node?.[key], original);
  assert(parent && parent[at.at(-1)] === from, `Scanner duration edit replaces the exact baseline value: ${path.join('.')}`);
  parent[at.at(-1)] = value;
}
// 2026-12-25 the course in the brake tour's temperature step: one supplement item says which course the 26 segments follow and what the drawn line is.
const trackEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261225-brake-track.json'));
assert(/^owner request/.test(trackEdits.status), 'The brake track edit cites the owner request');
for (const { path, from, value } of trackEdits.edits) {
  assert(path[0] === 'caseStudySupplements' && path[1] === 'brakeSim' && !path.includes('detailParagraphs'), `Brake track edit is the brake's supplement: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original);
  assert(parent && parent[path.at(-1)] === from, `Brake track edit replaces the exact baseline value: ${path.join('.')}`);
  parent[path.at(-1)] = value;
}
// 2026-12-25 the guitar education kit is a team project (owner): the My role line, and four sentences of the page's record in the team's voice.
const teamEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20261228-education-team.json'));
assert(/^owner fact/.test(teamEdits.status), 'The education edits cite the owner');
for (const { path, from, value } of teamEdits.edits) {
  assert(path[1] === 'education' && !path.includes('detailParagraphs') && !path.includes('chapters'), `Education edit stays in its own summary and record: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original);
  assert(parent && parent[path.at(-1)] === from, `Education edit replaces the exact baseline value: ${path.join('.')}`);
  parent[path.at(-1)] = value;
}
// Only the owner's kit price correction may change the archive (stored as paragraphs in the baseline).
const design = JSON.parse(await read('tools/readability-tests/approved-edits-20261231-design.json'));
for (const { path, from, value, add } of design.edits) {
  const archive = path.includes('detailParagraphs');
  if (archive) {
    assert.deepEqual(path.slice(0, 5), ['caseStudyData', 'education', 'chapters', 0, 'detailParagraphs']);
    assert.equal(value, from.replace('A roughly $100 cost goal', 'A $100 target price').replace('cost about $80 and took', 'took'));
  }
  const at = archive ? path.with(4, 'paragraphs') : path;
  const parent = at.slice(0, -1).reduce((node, key) => node[key], original);
  if (add) assert(['caseStudySupplements.ftc', 'caseStudySupplements.pool.gallery', 'caseStudySupplements.pool.media',
    'caseStudyData.pool.chapters.3.pair', 'caseStudyData.pool.chapters.3.pairCaption'].includes(path.join('.')));
  assert.deepEqual(parent[at.at(-1)], from, `Design edit replaces the exact prior value: ${path.join('.')}`);
  parent[at.at(-1)] = value;
}
for (const { path, from, value } of design.reading) {
  assert(path[2] === 'chapters' && ['paragraphs', 'title'].includes(path[4]));
  const prior = brakeEdits.reading.find(item => item.path.join('.') === path.join('.'));
  if (prior) {
    assert.equal(prior.value, from);
    prior.value = value;
  }
}
const expandedChapters = new Set([...refreshEdits.expandedChapters, ...lineEdits.expandedChapters, ...guitarEdits.expandedChapters]); // (the line follower's two, 2026-12-25: what its tour quotes; the same cap)
assert(Number.isInteger(refreshEdits.readingCap) && refreshEdits.readingCap <= 800, 'Expanded reading copy keeps a cap');
const current = archiveOrder(data(sources));
const ftcPlay = JSON.parse(await read('tools/readability-tests/approved-edits-20270102-ftc.json'));
for (const { path, from, value } of ftcPlay.edits) {
  assert.deepEqual(path.reduce((obj,k)=>obj[k],published.caseStudyData.ftc),value);
  if (path[0] === 'chapters') { assert.deepEqual(path,['chapters',3,'paragraphs',1]); continue; }
  assert.equal(path[0],'engineering');
  const record=path.slice(0,-1).reduce((obj,k)=>obj[k],original.caseStudyData.ftc);
  assert.deepEqual(record[path.at(-1)],from);
  record[path.at(-1)]=value;
}
expandedChapters.add('ftc/result');
const photo = original.caseStudySupplements.ftc;
assert.equal(photo.gallery[0].src,ftcPlay.cover.from);
photo.gallery[0].src=ftcPlay.cover.to;
photo.media[ftcPlay.cover.to]=photo.media[ftcPlay.cover.from];
delete photo.media[ftcPlay.cover.from];
// Observed user tests supersede the old next steps. The baseline keeps archives in paragraphs.
const play = JSON.parse(await read('tools/readability-tests/approved-edits-20270101-pool.json'));
expandedChapters.add('pool/iteration');
for (const { path, from, value } of play.edits) {
  assert.equal(path[1], 'pool');
  assert.deepEqual(path.reduce((obj, key) => obj[key], published), value, path.join('.'));
  if (path[4] === 'paragraphs') continue; // reading copy has no equivalent in the archive baseline
  if (path[4] === 'detailParagraphs') {
    assert.deepEqual(path.slice(2), ['chapters', 3, 'detailParagraphs', 1]);
    path[4] = 'paragraphs';
  }
  const parent = path.slice(0, -1).reduce((obj, key) => obj[key], original);
  assert.deepEqual(parent[path.at(-1)], from, path.join('.'));
  parent[path.at(-1)] = value;
}
const kit = JSON.parse(await read('tools/readability-tests/approved-edits-20270103-education.json'));
expandedChapters.add('education/testing');
for (const {path, from, value, add} of kit.edits) {
  assert.equal(path[1], 'education');
  assert.deepEqual(path.reduce((o,k) => o[k], published), value, path.join('.'));
  if (path[4] === 'paragraphs') continue;
  if (add) assert.deepEqual(path, ['caseStudySupplements','education','sections',4]);
  if (path[4] === 'detailParagraphs') {
    assert.deepEqual(path.slice(2,5), ['chapters',2,'detailParagraphs']);
    assert([0,1].includes(path[5]));
    path[4] = 'paragraphs';
  }
  const parent = path.slice(0,-1).reduce((o,k) => o[k], original);
  assert.deepEqual(parent[path.at(-1)], from, path.join('.'));
  parent[path.at(-1)] = value;
}
const poolCard = (await read('index.html')).split('id="project-pool"')[1].split('</article>')[0];
assert.equal(poolCard.match(/<p class="project-sub">(.+?)<\/p>/)[1].replace(/<[^>]*>/g, ''), play.card.value);
const keys = Object.keys(original.caseStudyData); const shown = keys.filter((key) => !['formlabs', 'ansysCfd'].includes(key)); // two projects left the site on 2026-12-30: their records stay, their pages do not
const homepageOrder = [...(await read('index.html')).matchAll(/<article class="project-card"[^>]*data-project="([^"]+)"/g)].map(match => match[1]);
let checks = 0;
async function check(name, run) {
  try { await run(); checks++; console.log(`ok ${checks} - ${name}`); }
  catch (error) { error.message = `${name}: ${error.message}`; throw error; }
}

class EventHost {
  listeners = new Map();
  addEventListener(type, fn, options = {}) {
    if (options.signal?.aborted) return;
    const item = { fn, capture: options === true || !!options.capture, once: !!options.once };
    const list = this.listeners.get(type) || []; list.push(item); this.listeners.set(type, list);
    options.signal?.addEventListener('abort', () => this.removeEventListener(type, fn), { once: true });
  }
  removeEventListener(type, fn) { this.listeners.set(type, (this.listeners.get(type) || []).filter(item => item.fn !== fn)); }
  fire(event, capture) {
    for (const item of [...(this.listeners.get(event.type) || [])]) {
      if (capture !== undefined && item.capture !== capture) continue;
      item.fn.call(this, event);
      if (item.once) this.removeEventListener(event.type, item.fn);
    }
  }
  dispatchEvent(event) { event.target ||= this; this.fire(event); return !event.defaultPrevented; }
}
class Element extends EventHost {
  constructor(tag = 'div', owner = null) {
    super(); this.tagName = tag.toUpperCase(); this.ownerDocument = owner;
    this.childNodes = []; this.attributes = {}; this.dataset = {}; this.style = { setProperty() {}, removeProperty() {} };
    this.classList = {
      contains: value => this.className.split(/\s+/).includes(value),
      add: (...values) => this.className = [...new Set([...this.className.split(/\s+/).filter(Boolean), ...values])].join(' '),
      remove: (...values) => this.className = this.className.split(/\s+/).filter(value => !values.includes(value)).join(' '),
      toggle: (value, force) => { const add = force ?? !this.classList.contains(value); this.classList[add ? 'add' : 'remove'](value); return add; },
    };
  }
  get children() { return this.childNodes.filter(child => child instanceof Element); }
  get parentNode() { return this.parentElement; }
  get id() { return this.attributes.id || ''; }
  set id(value) { this.setAttribute('id', value); }
  get className() { return this.attributes.class || ''; }
  set className(value) { this.attributes.class = value; }
  get open() { return this.hasAttribute('open'); }
  set open(value) { value ? this.setAttribute('open', '') : this.removeAttribute('open'); }
  get isConnected() { return !!this.ownerDocument?.contains(this); }
  get textContent() { return this.childNodes.map(node => typeof node === 'string' ? node : node.textContent).join(''); }
  set textContent(value) { this.childNodes = [String(value)]; }
  get href() { return new URL(this.getAttribute('href') || '', this.ownerDocument.baseURI).href; }
  set href(value) { this.setAttribute('href', value); }
  get hash() { return new URL(this.href).hash; }
  setAttribute(name, value) {
    this.attributes[name] = String(value);
    if (name.startsWith('data-')) this.dataset[name.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] = String(value);
  }
  getAttribute(name) { return this.attributes[name] ?? null; }
  hasAttribute(name) { return Object.hasOwn(this.attributes, name); }
  removeAttribute(name) { delete this.attributes[name]; }
  append(...children) { for (const child of children) { this.childNodes.push(child); if (child instanceof Element) { child.parentElement = this; child.ownerDocument ||= this.ownerDocument; } } }
  replaceChildren(...children) { this.childNodes = []; this.append(...children); }
  contains(node) { return node === this || this.children.some(child => child.contains(node)); }
  matches(selector) {
    return selector.split(',').some(part => {
      const pieces = part.trim().split(/\s+(?![^\[]*\])/);
      const simple = pieces.pop();
      if (!this.matchesSimple(simple)) return false;
      let parent = this.parentElement;
      while (pieces.length) {
        const previous = pieces.pop();
        if (previous === '>') { if (!parent?.matchesSimple(pieces.pop())) return false; parent = parent.parentElement; continue; }
        while (parent && !parent.matchesSimple(previous)) parent = parent.parentElement;
        if (!parent) return false;
        parent = parent.parentElement;
      }
      return true;
    });
  }
  matchesSimple(selector) {
    if (!selector) return false;
    const exclusions = [...selector.matchAll(/:not\(([^)]+)\)/g)].map(match => match[1]);
    if (exclusions.some(excluded => this.matchesSimple(excluded))) return false;
    selector = selector.replace(/:not\([^)]+\)/g, '');
    const structural = selector.replace(/\[[^\]]+\]/g, '');
    const tag = /^[\w-]+/.exec(structural)?.[0];
    if (tag && this.tagName !== tag.toUpperCase()) return false;
    for (const [, id] of structural.matchAll(/#([\w-]+)/g)) if (this.id !== id) return false;
    for (const [, cls] of structural.matchAll(/\.([\w-]+)/g)) if (!this.classList.contains(cls)) return false;
    for (const [, attr, operator, value] of selector.matchAll(/\[([\w-]+)(?:([*^$]?=)["']?([^\]"']*)["']?)?\]/g)) {
      const actual = this.getAttribute(attr); if (actual === null) return false;
      if (operator === '=' && actual !== value || operator === '^=' && !actual.startsWith(value) || operator === '$=' && !actual.endsWith(value) || operator === '*=' && !actual.includes(value)) return false;
    }
    return true;
  }
  closest(selector) { return this.matches(selector) ? this : this.parentElement?.closest(selector) || null; }
  querySelectorAll(selector) { return this.children.flatMap(child => [...(child.matches(selector) ? [child] : []), ...child.querySelectorAll(selector)]); }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  set innerHTML(html) {
    this.rawHTML = html; this.childNodes = []; const stack = [this];
    for (const match of html.matchAll(/<!--[\s\S]*?-->|<![^>]*>|<\/?[\w-]+(?:\s[^<>]*?)?\s*\/?\s*>|[^<]+/g)) {
      const token = match[0];
      if (token.startsWith('<!')) continue;
      if (!token.startsWith('<')) { stack.at(-1).append(decode(token)); continue; }
      const tag = /^<\/?([\w-]+)/.exec(token)[1].toLowerCase();
      if (token.startsWith('</')) { while (stack.length > 1 && stack.pop().tagName !== tag.toUpperCase()) {} continue; }
      const node = new Element(tag, this.ownerDocument);
      const attrs = token.slice(tag.length + 1, token.length - 1);
      for (const attr of attrs.matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) node.setAttribute(attr[1], decode(attr[2] ?? attr[3] ?? attr[4] ?? ''));
      stack.at(-1).append(node);
      if (!['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'].includes(tag) && !token.endsWith('/>')) stack.push(node);
    }
  }
  get innerHTML() { return this.rawHTML || ''; }
  getBoundingClientRect() { return this.box || { top: 100, bottom: 800, left: 0, right: 900, width: 900, height: 700 }; }
  scrollIntoView(options) { this.scrolls ||= []; this.scrolls.push(options); }
  focus() { this.ownerDocument.activeElement = this; }
  showModal() { this.open = true; }
  close() { this.open = false; this.dispatchEvent({ type: 'close' }); }
}

async function render(key, { studio = false, hash = '', embedded = false, legacy = false } = {}) {
  const page = studio ? 'project-3d.html' : 'case-study.html';
  const location = new URL(`https://portfolio.test/${page}${legacy ? '' : `?project=${key}${embedded ? '&studioFrame=1' : ''}`}${legacy ? `#${key}` : hash}`);
  const document = new Element('document'); document.ownerDocument = document; document.baseURI = location.href;
  document.innerHTML = pages[page]; document.body = document.querySelector('body');
  document.getElementById = id => document.querySelectorAll('[id]').find(node => node.id === id) || null;
  document.createElement = tag => new Element(tag, document);
  // case-study.js reads documentElement.dataset.vtEntry (page-transitions-20261027.js marks a card-morph arrival).
  document.documentElement = document.querySelector('html') || new Element('html', document);
  const window = new EventHost(); const messages = [], frames = new Map(), timers = new Map(), historyChanges = [];
  window.scrollY = 0; window.innerHeight = 900; window.innerWidth = 1280; window.location = location;
  window.scrollTo = options => { window.scrollY = options.top; };
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  window.parent = embedded ? { postMessage(message, origin) { messages.push({ ...plain(message), origin }); } } : window;
  const history = {
    state: { retained: 'state' },
    replaceState(state, unused, url) { this.state = state; location.href = String(url); historyChanges.push(['replace', location.href]); },
    pushState() { assert.fail('Case rendering/opening records must not create a history entry'); },
  };
  let handle = 0;
  const context = vm.createContext({ window, document, location, history, console, URL, URLSearchParams, AbortController,
    innerHeight: 900, innerWidth: 1280, HTMLElement: Element, HTMLImageElement: Element,
    // Minimal stubs for the drawn arrival (case-study.js): a clock and Element.prototype.animate feature detection.
    performance: { now: () => 0 },
    Element: class { animate() { return { finished: Promise.resolve(), cancel() {}, updatePlaybackRate() {} }; } },
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
    Event: class { constructor(type) { this.type = type; } },
    CustomEvent: class { constructor(type, options = {}) { this.type = type; Object.assign(this, options); } },
    Image: class extends Element { constructor() { super('img', document); } },
    requestAnimationFrame(fn) { const id = ++handle; frames.set(id, fn); return id; },
    cancelAnimationFrame(id) { frames.delete(id); },
    setTimeout(fn, delay) { const id = ++handle; timers.set(id, { fn, delay }); return id; },
    clearTimeout(id) { timers.delete(id); },
    fetch: async url => { assert.equal(url.split('?')[0], coverPath); return { ok: true, json: async () => coverCatalog }; },
  });
  Object.assign(window, { requestAnimationFrame: context.requestAnimationFrame, cancelAnimationFrame: context.cancelAnimationFrame });
  for (const file of files) vm.runInContext(sources[file], context, { filename: file });
  if (embedded) vm.runInContext(bridge, context, { filename: 'studio-project-bridge.js' });
  await vm.runInContext(renderer, context, { filename: 'case-study.js' });
  function flush() { for (let i = 0; frames.size && i < 10; i++) { const pending = [...frames.values()]; frames.clear(); pending.forEach(fn => fn(0)); } assert.equal(frames.size, 0, 'No continuous renderer loop'); }
  flush();
  function click(node, options = {}) {
    assert(node, 'Click target exists');
    const event = { type: 'click', target: node, button: 0, defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; }, ...options };
    const path = []; for (let p = node; p; p = p.parentElement) path.push(p);
    [...path].reverse().forEach(p => p.fire(event, true)); path.forEach(p => p.fire(event, false));
    flush(); return event;
  }
  return { document, window, location, history, historyChanges, messages, context, flush, click,
    root: document.getElementById('case-main'),
    hash(value) { location.hash = value; window.dispatchEvent({ type: 'hashchange' }); flush(); },
    receive(url) { window.dispatchEvent({ type: 'message', origin: location.origin, source: window.parent,
      data: { protocol: 'kw-studio-project-v1', type: 'location', url } }); flush(); },
  };
}
function content(node) { assert(node, 'Required content node exists'); return normalize(node.textContent); }
function containsText(node, text, label = text) { assert(content(node).includes(normalize(text)), `Missing ${label}`); }
function galleryFor(key) { return [...(current.projectData[key].gallery || []), ...(current.caseStudySupplements[key]?.gallery || [])]; }

// 2026-12-27 the rotor's V3 (owner), after every earlier edit: the brake's own data only, each with the exact published value it replaces; the archives stay as they are.
const rotorEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20270107-rotor-v3.json'));
assert(/^owner request/.test(rotorEdits.status), 'The V3 edits cite the owner request');
for (const { path, from, value, add } of rotorEdits.edits) {
  assert(path[1] === 'brakeSim' && !path.includes('detailParagraphs') && !path.includes('paragraphs'), `V3 edit stays with the brake and out of the archives: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original);
  assert.deepEqual(parent[path.at(-1)], add ? undefined : from, `V3 edit replaces the exact baseline value: ${path.join('.')}`);
  parent[path.at(-1)] = value;
}
// 2026-12-27, the same day: one fatigue result and the two strength results named by what they are based on (owner), after the V3 edits.
const worstCaseEdits = JSON.parse(await read('tools/readability-tests/approved-edits-20270108-one-fatigue.json'));
assert(/^owner request/.test(worstCaseEdits.status), 'The fatigue edits cite the owner request');
for (const { path, from, value } of worstCaseEdits.edits) {
  assert(path[1] === 'brakeSim' && !path.includes('detailParagraphs') && !path.includes('paragraphs'), `Fatigue edit stays with the brake and out of the archives: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original);
  assert.deepEqual(parent[path.at(-1)], from, `Fatigue edit replaces the exact published value: ${path.join('.')}`);
  parent[path.at(-1)] = value;
}
for (const { path, from, value } of worstCaseEdits.reading) { const entry = rotorEdits.reading.find((edit) => edit.path.join('.') === path.join('.')); assert.equal(entry.value, from); entry.value = value; }
// (reading copy it changed again is held against its words, not the earlier ones)
const rotorReading = new Set(rotorEdits.reading.map(({ path }) => path.join('.')));
for (const { path } of rotorEdits.reading) assert(path[1] === 'brakeSim' && path[2] === 'chapters' && ['paragraphs', 'title'].includes(path[4]));

// 2026-12-27 the page copy as a short design review, 12 projects (owner's approval; copy-20270109), after every edit above: goals, constraints, results and closing
// lines, and the reading copy and three titles of their chapters. What the page no longer says stands in a new last section, "Design review notes"; the archive keeps its words.
for (const { path, from, value, add, remove } of copyEdits.edits) {
  assert(!path.includes('detailParagraphs') && !path.includes('chapters'), `Copy edit stays out of the archives: ${path.join('.')}`);
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original), key = path.at(-1);
  if (add) { assert(Array.isArray(parent) && path.at(-2) === 'sections' && key === parent.length && value.title === 'Design review notes', `Copy addition is a new last section: ${path.join('.')}`); parent.push(plain(value)); continue; }
  assert.deepEqual(parent[key], from, `Copy edit replaces the exact published value: ${path.join('.')}`);
  if (remove) delete parent[key]; else parent[key] = plain(value);
}
for (const { path, from, value } of [...steeringEdits.reading, ...distanceEdits.reading]) { const entry = copyEdits.reading.find((edit) => edit.path.join('.') === path.join('.')); assert.deepEqual(entry.value, from); entry.value = value; }
for (const { path, from, value } of steeringEdits.edits) {
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original);
  assert.equal(parent[path.at(-1)], from, `Steering edit replaces the exact published value: ${path.join('.')}`);
  parent[path.at(-1)] = value;
}

for (const { path, from, value } of payloadEdits.reading) { const entry = copyEdits.reading.find((edit) => edit.path.join('.') === path.join('.')); assert.deepEqual(entry.value, from); entry.value = value; }
for (const { path, from, value } of payloadEdits.edits) {
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original);
  assert.equal(parent[path.at(-1)], from, `AURA edit replaces the exact published value: ${path.join('.')}`);
  parent[path.at(-1)] = value;
}
// (one archive sentence is on the page and says the old number: its number and verb change, and nothing else in it)
assert.equal(payloadEdits.archive.length, 1);
for (const { path, from, value } of payloadEdits.archive) {
  assert.equal(value, from.replace('carried 300 lb', 'carried a race car and its driver, about 400 lb together,')); const { paragraphs } = original.caseStudyData.aura.chapters[path[3]];
  assert.equal(paragraphs[path[5]], from); paragraphs[path[5]] = value;
}
// (the order edits last: a chapter's reading copy and title where an earlier approval holds them, the rest in place)
for (const { path, from, value } of [...orderEdits.reading, ...orderEdits.titles]) {
  const entry = [...copyEdits.reading, ...copyEdits.titles].find((edit) => edit.path.join('.') === path.join('.'));
  if (entry) { assert.deepEqual(entry.value, from, path.join('.')); entry.value = value; } else copyEdits[path.at(-1) === 'title' ? 'titles' : 'reading'].push({ path, from, value });
}
for (const { path, from, value, add } of [...orderEdits.edits, ...orderEdits.labels]) {
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original);
  if (add) { assert.equal(path.at(-1), parent.length); parent.push(plain(value)); continue; }
  assert.deepEqual(parent[path.at(-1)], from, `Order edit replaces the exact published value: ${path.join('.')}`);
  parent[path.at(-1)] = value;
}

for (const { path, from, value } of toleranceEdits.reading) { const entry = copyEdits.reading.find((edit) => edit.path.join('.') === path.join('.')); assert.deepEqual(entry.value, from); entry.value = value; }
for (const { path, from, value } of toleranceEdits.edits) {
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original);
  assert.deepEqual(parent[path.at(-1)], from, `Tolerance edit replaces the exact published value: ${path.join('.')}`);
  parent[path.at(-1)] = plain(value);
}

for (const { path, from, value } of lastEdits.reading) { const entry = copyEdits.reading.find((edit) => edit.path.join('.') === path.join('.')); assert.deepEqual(entry.value, from); entry.value = value; }
for (const { path, from, value, add } of lastEdits.edits) {
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original);
  if (add) { assert.equal(path.at(-1), parent.length); parent.push(plain(value)); continue; }
  assert.deepEqual(parent[path.at(-1)], from, `Last fix replaces the exact published value: ${path.join('.')}`);
  parent[path.at(-1)] = plain(value);
}
swapMedia(original, lastEdits.media.from, lastEdits.media.value);
for (const { path, from, value } of sideEdits.reading) { const entry = copyEdits.reading.find((edit) => edit.path.join('.') === path.join('.')); if (entry) { assert.deepEqual(entry.value, from); entry.value = value; } else copyEdits.reading.push({ path, from, value }); }
for (const { path, from, value, add } of sideEdits.edits) {
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original);
  if (add) { assert.equal(path.at(-1), parent.length); parent.push(plain(value)); continue; }
  assert.deepEqual(parent[path.at(-1)], from, `Side-load edit replaces the exact published value: ${path.join('.')}`);
  parent[path.at(-1)] = plain(value);
}
for (const [kind, list] of [['reading', plainEdits.reading], ['titles', plainEdits.titles]]) for (const { path, from, value } of list) {
  const entry = copyEdits[kind].find((edit) => edit.path.join('.') === path.join('.')); if (entry) { assert.deepEqual(entry.value, from, path.join('.')); entry.value = value; } else copyEdits[kind].push({ path, from, value });
}
for (const { path, from, value, add } of plainEdits.edits) {
  const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original);
  if (add && !Array.isArray(parent)) { assert(!(path.at(-1) in parent)); parent[path.at(-1)] = plain(value); continue; }
  if (add) { assert.equal(path.at(-1), parent.length); parent.push(plain(value)); continue; }
  assert.deepEqual(parent[path.at(-1)], from, `Plain-words edit replaces the exact published value: ${path.join('.')}`);
  parent[path.at(-1)] = plain(value);
}
for (const { path, from, value } of thermometerEdits.edits) { const parent = path.slice(0, -1).reduce((node, key) => node?.[key], original); assert.equal(parent[path.at(-1)], from); parent[path.at(-1)] = value; }
swapThermometer(original, thermometerEdits.media.from, thermometerEdits.media.value);
for (const { path, value, add } of cageEdits.edits) { const node = path.slice(0, -1).reduce((node, key) => node?.[key], original); if (add) node.splice(path.at(-1), 0, plain(value)); else node[path.at(-1)] = value; }

await check('17 projects / 68 chapter archives preserve the exact baseline paragraphs and all other data', () => {
  assert.equal(keys.length, 17); let chapterCount = 0; let paragraphCount = 0;
  assert.deepEqual(Object.keys(current.caseStudyData), keys);
  // (owner, 2026-12-24 and 2026-12-25: the CFD project and Smelly are off the homepage; their pages stay, without a number, and lead to the first project)
  assert.equal(homepageOrder.length, 15);
  assert.deepEqual([...homepageOrder, 'formlabs', 'ansysCfd'].sort(), [...keys].sort());
  for (const key of keys) {
    const before = original.caseStudyData[key]; const after = plain(current.caseStudyData[key]);
    const position = homepageOrder.indexOf(key);
    assert.equal(after.number, position < 0 ? undefined : String(position + 1).padStart(2, '0'), `${key}: case number follows homepage`);
    assert.equal(after.next, homepageOrder[(position + 1) % homepageOrder.length], `${key}: next route follows homepage`);
    assert.deepEqual(after.summary.map(([label]) => label), ['My role', 'Result', 'Status'], `${key}: first-screen summary labels`);
    after.number = before.number; after.next = before.next;
    assert.equal(after.chapters.length, before.chapters.length, key);
    for (const [index, chapter] of after.chapters.entries()) {
      chapterCount++; const old = before.chapters[index];
      paragraphCount += old.paragraphs.length;
      assert.deepEqual(chapter.detailParagraphs, old.paragraphs, `${key}/${old.id}: verbatim engineering archive`);
      assert(chapter.paragraphs.length >= 1 && chapter.paragraphs.length <= 2, `${key}/${old.id}: one or two compact paragraphs`);
      assert(chapter.paragraphs.every(text => typeof text === 'string' && text.trim()), `${key}/${old.id}: no empty reading copy`);
      const now = copyEdits.reading.find(({ path }) => path[1] === key && path[3] === index); if (now) assert.deepEqual(chapter.paragraphs, now.value, `${key}/${old.id}: reading copy as approved`);
      if (key === addition.key) { assert.deepEqual(now.from, newReading.get(old.id), `${key}/${old.id}: reading copy as added`); assert.equal(chapter.title, old.title, `${key}/${old.id}: title as added`); }
      const reading = chapter.paragraphs.join(' ').length;
      assert(reading < old.paragraphs.join(' ').length || (expandedChapters.has(`${key}/${old.id}`) && reading <= refreshEdits.readingCap), `${key}/${old.id}: first reading is shorter (or a listed 2026-11-20 expansion within the cap)`);
      chapter.title = old.title; chapter.paragraphs = old.paragraphs; delete chapter.detailParagraphs;
    }
    assert.deepEqual(after, before, `${key}: identities, labels, summaries, engineering checks, notes, images, covers, downloads and next route`);
  }
  for (const { path, value } of [...[...brakeEdits.reading, ...design.reading].filter(({ path }) => !rotorReading.has(path.join('.'))), ...rotorEdits.reading]) assert.equal(path.reduce((node, key) => node?.[key], published), value, `Approved reading copy: ${path.join('.')}`);
  for (const { path, value } of javelinEdits.reading) assert.equal(path.reduce((node, key) => node?.[key], published), value, `Javelin reading copy: ${path.join('.')}`);
  for (const { path, value } of carbonEdits.reading) assert.equal(path.reduce((node, key) => node?.[key], published), value, `Carbon seat reading copy: ${path.join('.')}`);
  assert.equal(chapterCount, 68);
  assert.equal(paragraphCount, 143);
  for (const name of ['projectData', 'caseStudySupplements', 'caseStudyMedia']) assert.deepEqual(current[name], original[name], `${name} preserved in full`);
});

await check('Original cover catalog and tracked model / scientific-image / animation assets are untouched', async () => {
  assert.deepEqual(JSON.parse(await read('assets/editorial/animation-covers.json')), JSON.parse(git('cat-file', 'blob', `${baseline}:assets/editorial/animation-covers.json`)));
  const changed = git('diff', '--no-ext-diff', '--name-only', '-z', baseline, '--', 'models', 'assets').split('\0').filter(Boolean);
  const presentationAssets = name => name.startsWith('assets/exploded/white-20261011/') ||
    // 2026-12-03 steering model tour: the lower shaft's FEA displacement field (new dated folder).
    name.startsWith('assets/model-tour/steering-fea-20261203/') ||
    // 2026-12-04 steering model tour v2: the same field with the von Mises stress added (new dated folder).
    name.startsWith('assets/model-tour/steering-fea-20261204/') ||
    // 2026-12-05 vine robot model tour v2: the reinforcement study's saved field and its provenance (new dated folder).
    name.startsWith('assets/model-tour/vineRobot-fea-20261205/') ||
    // 2026-12-05: the owner's SolidWorks screenshots of the saved vine reinforcement study (new dated folder).
    name.startsWith('assets/vine-fea-saved-20261205/') ||
    // 2026-12-15 steering fatigue beat: the cross screws' von Mises field and its provenance (new dated folder).
    name.startsWith('assets/model-tour/steering-fatigue-20261215/') ||
    // 2026-12-21 steering tour's machines: models fetched after the tour has started (new dated folder).
    name.startsWith('assets/model-tour/steering-machines-20261221/') ||
    // 2026-12-27 steering tour, the Mk.7 steering and its lower joint in the free-play and screws beats (new dated folder).
    name.startsWith('assets/model-tour/steering-mk7-20270110/') ||
    // 2026-12-28 steering tour, the upper cage's welding jig (new dated folder).
    name.startsWith('assets/model-tour/steering-jig-20270115/') ||
    // 2026-12-22 steering tour, the making shown closer: the close mill with its shade worked out again (new dated folder).
    name.startsWith('assets/model-tour/steering-process-20261222/') ||
    // 2026-12-24 the AURA module's tour (new dated folders; tools/aura-20261223/README.md): the front swerve module, its cover and its line drawing.
    ['assets/studio-motion/aura-20261223/', 'assets/editorial/aura-20261223/', 'assets/detail-drawing-20261224-aura/'].some(prefix => name.startsWith(prefix)) ||
    // 2026-12-24 the Mk.7 seat's tour (new dated folders; tools/seat-mk7-20261224/README.md): its model, the two machines, cover and line drawing.
    ['assets/studio-motion/seat-mk7-20261224/', 'assets/model-tour/seat-mk7-20261224/', 'assets/model-tour/seat-fea-20261224/', 'assets/editorial/seat-mk7-20261224/', 'assets/detail-drawing-20261224-seat/'].some(prefix => name.startsWith(prefix)) ||
    // 2026-12-24 the brake rotor's tour (new dated folders; tools/brake-front-20261223/README.md): the front brake's model, the tour's
    // rotor versions and surface grinder, and the line drawings of the versions.
    ['assets/studio-motion/brake-front-20261223/', 'assets/model-tour/brake-front-20261223/', 'assets/brake-iterations-20261224/', 'assets/editorial/brake-front-20261223/', 'assets/detail-drawing-20261224-brake/'].some(prefix => name.startsWith(prefix)) ||
    // 2026-12-24 the brake rotor's tour: the front brake's simulated temperatures over 22 laps, thinned (new dated folder).
    name.startsWith('assets/model-tour/brake-heat-20261223/') ||
    name.startsWith('assets/model-tour/brake-track-20261227/') ||
    // 2026-12-23 the sheet-cutting kit's machine: a plain abrasive waterjet (new dated folder).
    name.startsWith('assets/model-tour/waterjet-20261223/') ||
    // 2026-12-24 the carbon seat's tour (new dated folders; tools/carbon-seat-20261223/README.md): its model and making, cover and line drawing.
    ['assets/studio-motion/carbon-seat-20261223/', 'assets/editorial/carbon-seat-20261223/', 'assets/detail-drawing-20261224-carbon-seat/'].some(prefix => name.startsWith(prefix)) ||
    // 2026-12-23 the vine robot's model as photographed: see-through pail, screws, motor (new dated folder; tools/vine-robot-20261223/README.md).
    name.startsWith('assets/studio-motion/vine-robot-20261223/') ||
    // 2026-12-24 the Javelin's tour (new dated folders; tools/javelin-20261223/README.md): its model, cover and line drawing.
    ['assets/studio-motion/javelin-20261223/', 'assets/editorial/javelin-20261223/', 'assets/detail-drawing-20261224-javelin/'].some(prefix => name.startsWith(prefix)) ||
    // 2026-12-27 the material tests' model and tour (new dated folders; tools/material-test-20261227/README.md).
    ['assets/studio-motion/material-test-20261227/', 'assets/model-tour/material-test-20261227/'].some(prefix => name.startsWith(prefix))|| name === 'tools/readability-tests/approved-edits-20261227-materialTest.json' ||
    // 2026-12-24 the scanner's model and tour (new dated folders; tools/scanner-20261223/README.md, tools/model-tour/README.md).
    ['assets/studio-motion/scanner-20261223/', 'assets/model-tour/scanner-20261223/', 'assets/editorial/scanner-20261223/', 'assets/detail-drawing-scanner-20261224/'].some(prefix => name.startsWith(prefix)) ||
    // polish-20261222: the CFD chapter 01 picture, a lossless crop of a screenshot already published (new dated folder).
    name === 'assets/ansys-cfd-20261222/task-list.webp' ||
    // guides-20261222: steps of the published leadership photograph and a render of the published rotor model (new dated folder).
    name.startsWith('assets/home-20261222/') ||
    // 2026-12-23 jA/Cket cooling module: its live package, covers and figures (new dated folders).
    ['assets/studio-motion/jacket-20261223/', 'assets/editorial/jacket-20261223/', 'assets/jacket-20261223/'].some(prefix => name.startsWith(prefix)) ||
    // 2026-12-24 the same project's page: charts and the thermometer figure, homepage and detail frames with the two manifests that
    // read them, the cover list, and the line drawings of the card and of the page (new dated folders).
    ['assets/jacket-20261224/', 'assets/exploded/jacket-20261224/', 'assets/editorial/jacket-20261224/',
      'assets/editorial/lines-20261224/', 'assets/detail-drawing-20261224/'].some(prefix => name.startsWith(prefix)) ||
    ['assets/exploded/manifest-white-20261224.json', 'assets/exploded/manifest-detail-white-20261224.json'].includes(name) ||
    name.startsWith('assets/editorial/white-20261011/') ||
    ['assets/hero-fsae-20261013/subject-mask.svg', 'assets/hero-fsae-20261013/provenance.json'].includes(name) ||
    ['assets/hero-fsae-context-20261013/context-mask.svg', 'assets/hero-fsae-context-20261013/provenance.json'].includes(name) ||
    ['assets/exploded/manifest-white-20261011.json', 'assets/exploded/manifest-detail-white-20261011.json'].includes(name) ||
    // 2026-10-22: corrected public résumé, its desk preview, and new dated presentation variants.
    ['assets/kefan-wu-resume.pdf', 'assets/resume/manifest.json', 'assets/resume/resume.bcce93bcc67b1ae9.webp', 'assets/resume/resume.6e2237ad0f315510.webp',
      // 2026-10-23: seat wording aligned to the Job App October résumé.
      'assets/resume/resume.89405880a231552a.webp',
      // 2026-12-27: AURA's tested payload, about 400 lb.
      'assets/resume/resume.8bbc82c4da6cfe17.webp'].includes(name) ||
    ['assets/exploded/manifest-white-20261022.json', 'assets/exploded/manifest-detail-white-20261022.json'].includes(name) ||
    // 2026-10-24: scanner recolour pilot repoints its studio-motion source manifest
    // and the room catalogue to the recoloured scanner exhibit.
    ['assets/studio-motion/index.json', 'models/room-current/index.json'].includes(name) ||
    // 2026-10-24 (e42a05b4): scanner recolour assets, the manifests that read them and the recoloured exhibit.
    ['assets/exploded/manifest-white-20261024.json', 'assets/exploded/manifest-detail-white-20261024.json',
      'models/room-current/scanner.fa233fb3c1c58551.glb.gz'].includes(name) ||
    ['assets/exploded/scanner-color-20261024/', 'assets/editorial/scanner-color-20261024/',
      'assets/studio-motion/scanner-color-20261024/'].some(prefix => name.startsWith(prefix)) ||
    // 2026-10-27 "Drawn, then built": new dated line-drawing and callout assets.
    ['assets/hero-drawing-20261027/', 'assets/editorial/lines-20261027/', 'assets/detail-drawing-20261027/',
      'assets/detail-callouts-20261028/'].some(prefix => name.startsWith(prefix)) ||
    ['assets/editorial/white-20261022/', 'assets/method-20261022/', 'assets/og/', 'assets/hero-fsae-context-20261022/',
      'assets/studio-teaser-20261022/', 'models/baked/lowtier-20261022/',
      'assets/exploded/aura-reframe-20261022/', 'assets/editorial/aura-reframe-20261022/'].some(prefix => name.startsWith(prefix)) ||
    // 2026-12-03 (card-motion-20261203): new dated homepage card frame sets and the homepage manifest that reads them.
    name === 'assets/exploded/manifest-white-20261203.json' || name.startsWith('assets/exploded/card-motion-20261203/') ||
    // 2026-12-16 (steel-20261216): the steering parts re-rendered in matte steel (new dated frame, cover and source
    // folders), the two manifests and the cover catalog that read them, and the matte room exhibit.
    ['assets/exploded/manifest-white-20261216.json', 'assets/exploded/manifest-detail-white-20261216.json',
      'models/room-current/steering.b065bc84d245ad8a.glb.gz'].includes(name) ||
    ['assets/exploded/steering-steel-20261216/', 'assets/editorial/steering-steel-20261216/',
      'assets/studio-motion/steering-steel-20261216/'].some(prefix => name.startsWith(prefix)) ||
    // 2026-12-23 (steering-assembly-20261223): the live steering model's package with the three bearings and the lower shaft's
    // two cross screws and lock nuts added (new dated folder; tools/steering-assembly-20261223/README.md).
    name.startsWith('assets/studio-motion/steering-assembly-20261223/') ||
    // ... and the frames and covers rendered from it, with the two manifests that read them.
    ['assets/exploded/manifest-white-20261223.json', 'assets/exploded/manifest-detail-white-20261223.json'].includes(name) ||
    ['assets/exploded/steering-assembly-20261223/', 'assets/editorial/steering-assembly-20261223/'].some(prefix => name.startsWith(prefix)) ||
    // ... its line drawings (card and project pages) drawn again, and the studio's exhibit exported again with the same parts.
    ['assets/editorial/lines-20261223/', 'assets/detail-drawing-20261223/'].some(prefix => name.startsWith(prefix)) ||
    name === 'models/room-current/steering.f96a09aaf3c75d73.glb.gz' ||
    // 2026-12-28 (realism-20270118): the live steering package with the wheel's grips, twill, neutral steel and welds, and the jig in the same steel.
    ['assets/studio-motion/steering-realism-20270118/', 'assets/model-tour/steering-jig-20270118/'].some(prefix => name.startsWith(prefix)) ||
    // home-models-20261224: new models on the homepage and in the studio.
    ['assets/editorial/home-models-20261224/', 'assets/exploded/home-models-20261224/', 'assets/editorial/lines-20261224/', 'assets/detail-drawing-home-20261224/'].some(prefix => name.startsWith(prefix)) || ['assets/exploded/manifest-white-20261224.json', 'models/room-current/aura.e85c650cb61022f2.glb.gz', 'models/room-current/seat.ad2622552b67c021.glb.gz'].includes(name) ||
    // home-models-20261225: new models on the homepage and in the studio.
    ['assets/editorial/home-models-20261225/', 'assets/exploded/home-models-20261225/', 'assets/editorial/lines-20261225/', 'assets/detail-drawing-home-20261225/'].some(prefix => name.startsWith(prefix)) || ['assets/exploded/manifest-white-20261225.json', 'models/room-current/vineRobot.ea16b27563441d53.glb.gz', 'models/room-current/javelin.1487c63debb3ef82.glb.gz', 'models/room-current/scanner.776d168340b5a6ba.glb.gz', 'models/room-current/brakeSim.a7c31c4b9a101575.glb.gz', 'models/room-current/carbonSeat.d229204f424e3103.glb.gz'].includes(name) ||
    // home-models-20261226: new models on the homepage and in the studio.
    ['assets/editorial/home-models-20261226/', 'assets/exploded/home-models-20261226/', 'assets/editorial/lines-20261226/', 'assets/detail-drawing-home-20261226/'].some(prefix => name.startsWith(prefix)) || ['assets/exploded/manifest-white-20261226.json', 'models/room-current/brakeSim.4e588eb7b052c8cc.glb.gz'].includes(name) ||
    // 2026-12-25 Pool Sniper's tour (new dated folder; tools/pool-20261229/README.md) and its approved words.
    name.startsWith('assets/studio-motion/pool-20261229/') || name === 'tools/readability-tests/approved-edits-20261229-pool.json' ||
    // 2026-12-27 the line follower's tour (new dated folders; tools/line-follower-20261227/README.md): both cars, and the chassis' displacement.
    ['assets/studio-motion/line-follower-20261227/', 'assets/model-tour/line-follower-fea-20261227/'].some(prefix => name.startsWith(prefix)) ||
    // home-models-20261227: new models on the homepage and in the studio.
    ['assets/editorial/home-models-20261227/', 'assets/exploded/home-models-20261227/', 'assets/editorial/lines-20261227/', 'assets/detail-drawing-home-20261227/'].some(prefix => name.startsWith(prefix)) || ['assets/exploded/manifest-white-20261227.json', 'models/room-current/materialTest.3e99db4731e2c3a9.glb.gz', 'models/room-current/lineFollower.e2491e393d9cb7cb.glb.gz'].includes(name) ||
    // 2026-12-29 the guitar's tour (a new dated folder; tools/telecaster-20261229/README.md).
    name.startsWith('assets/studio-motion/telecaster-20261229/') ||
    // 2026-12-30 both packages again (new dated folders), and the owner's corrections.
    ['assets/studio-motion/ftc-20270103/', 'assets/studio-motion/ftc-20270102/', 'assets/ftc-practice-20270102/'].some(prefix=>name.startsWith(prefix)) ||
    /^assets\/pool-stills-20261231\/(launcher|before|after)-(640|1280)\.webp$/.test(name) ||
    ['assets/studio-motion/pool-20261230/', 'assets/studio-motion/telecaster-20261230/'].some(prefix => name.startsWith(prefix)) || name === 'tools/readability-tests/approved-edits-20261230-tour-fixes.json' ||
    name.startsWith('assets/studio-motion/education-20270103/') ||
    // home-models-20261229: new models on the homepage and in the studio.
    ['assets/editorial/home-models-20261229/', 'assets/exploded/home-models-20261229/', 'assets/editorial/lines-20261229/', 'assets/detail-drawing-home-20261229/'].some(prefix => name.startsWith(prefix)) || ['assets/exploded/manifest-white-20261229.json', 'models/room-current/pool.8c500da3ffe0e1c1.glb.gz', 'models/room-current/telecaster.4a8519306e676ab6.glb.gz'].includes(name) ||
    // home-models-20270103: new models on the homepage and in the studio.
    ['assets/editorial/home-models-20270103/', 'assets/exploded/home-models-20270103/', 'assets/editorial/lines-20270103/', 'assets/detail-drawing-home-20270103/'].some(prefix => name.startsWith(prefix)) ||
    // home-models-20270102: new models on the homepage and in the studio.
    ['assets/editorial/home-models-20270102/', 'assets/exploded/home-models-20270102/', 'assets/editorial/lines-20270102/', 'assets/detail-drawing-home-20270102/'].some(prefix => name.startsWith(prefix)) || ['assets/exploded/manifest-white-20270102.json', 'models/room-current/education.73369d95069a827c.glb.gz', 'models/room-current/ftc.47e2458305b9cbb8.glb.gz'].includes(name) ||
    // home-models-20270103: new models on the homepage and in the studio.
    ['assets/editorial/home-models-20270103/', 'assets/exploded/home-models-20270103/', 'assets/editorial/lines-20270103/', 'assets/detail-drawing-home-20270103/'].some(prefix => name.startsWith(prefix)) || ['assets/exploded/manifest-white-20270103.json', 'models/room-current/ftc.ebb7c2170353d991.glb.gz'].includes(name) ||
    // 2026-12-27 the rotor's V3: the front brake's model and the tour's kit with it, its line drawing and the homepage's picture of it (tools/brake-front-20261223/README.md).
    ['assets/studio-motion/brake-front-20270107/', 'assets/model-tour/brake-front-20270107/', 'assets/brake-iterations-20270107/', 'assets/home-20270107/', 'assets/model-tour/brake-v3-20270107/', 'assets/model-tour/brake-heat-20270107/', 'assets/brake-v3-maps-20270107/', 'assets/model-tour/brake-v3-20270108/', 'assets/brake-v3-maps-20270108/'].some(prefix => name.startsWith(prefix)) ||
    // jacket-20270113 jA/Cket as a whole: the tour's model, and the page's cover and line drawing of it (tools/jacket-whole-20270113/README.md).
    ['assets/model-tour/jacket-whole-20270118/', 'assets/model-tour/jacket-whole-20270113/', 'assets/editorial/home-models-20270118/', 'assets/detail-drawing-home-20270118/', 'assets/editorial/home-models-20270113/', 'assets/detail-drawing-home-20270113/'].some(prefix => name.startsWith(prefix)) ||
    // home-models-20270107: new models on the homepage and in the studio.
    ['assets/editorial/home-models-20270107/', 'assets/exploded/home-models-20270107/', 'assets/editorial/lines-20270107/', 'assets/detail-drawing-home-20270107/'].some(prefix => name.startsWith(prefix)) || ['assets/exploded/manifest-white-20270107.json', 'models/room-current/brakeSim.53bc59225fa81851.glb.gz'].includes(name) ||
    // 2026-12-28 the Mk.7 seat's 1 g and side-load fields (new dated folder).
    name.startsWith('assets/model-tour/seat-fea-20270116/') ||
    // 2026-12-28 jA/Cket's chart of the thermal model before and after its correction (new dated folder).
    name.startsWith('assets/jacket-20270116/') ||
    // 2027-01-18 jA/Cket's thermometer in the tour's colours (new dated folder).
    name.startsWith('assets/jacket-20270118/') ||
    // home-models-20270115: jA/Cket's homepage card with the whole product.
    ['assets/exploded/home-models-20270115/', 'assets/editorial/lines-20270115/'].some(prefix => name.startsWith(prefix)) || name === 'assets/exploded/manifest-white-20270115.json' ||
    // 2027-01-18 the brake's tour with its new surfaces, and the Mk.7 seat's sheet on white (new dated folders).
    ['assets/studio-motion/brake-front-20270118/', 'assets/model-tour/brake-front-20270118/', 'assets/editorial/seat-sheet-20270118/', 'assets/model-tour/material-test-20270118/', 'assets/studio-motion/education-20270118/', 'assets/studio-motion/ftc-20270118/', 'assets/studio-motion/line-follower-20270118/', 'assets/studio-motion/material-test-20270118/', 'assets/studio-motion/pool-20270118/', 'assets/studio-motion/seat-mk7-20270118/', 'assets/studio-motion/telecaster-20270118/'].some(prefix => name.startsWith(prefix)) ||
    // 2027-01-20 the guitar with the pickguard that follows the body's waist (new dated folder).
    name.startsWith('assets/studio-motion/telecaster-20270120/') ||
    // home-models-20270118: new models on the homepage and in the studio.
    ['assets/editorial/home-models-20270118/', 'assets/exploded/home-models-20270118/', 'assets/editorial/lines-20270118/', 'assets/detail-drawing-home-20270118/'].some(prefix => name.startsWith(prefix)) || ['assets/exploded/manifest-white-20270118.json', 'models/room-current/steering.c18e59f203e23fd5.glb.gz', 'models/room-current/brakeSim.54dbcdbeae75b290.glb.gz', 'models/room-current/seat.d7bfdcd35cadccd4.glb.gz', 'models/room-current/materialTest.988db29a9757a7a5.glb.gz', 'models/room-current/pool.a238cfb78a17fdbe.glb.gz', 'models/room-current/lineFollower.58a72fdf296b2c39.glb.gz', 'models/room-current/telecaster.62d6feedfdffe454.glb.gz', 'models/room-current/education.9d2bcde0702ad525.glb.gz', 'models/room-current/ftc.416f0419ff0d6ed3.glb.gz'].includes(name) ||
    // home-models-20270120: new models on the homepage and in the studio.
    ['assets/editorial/home-models-20270120/', 'assets/exploded/home-models-20270120/', 'assets/editorial/lines-20270120/', 'assets/detail-drawing-home-20270120/'].some(prefix => name.startsWith(prefix)) || ['assets/exploded/manifest-white-20270120.json', 'models/room-current/telecaster.833c1369549f6282.glb.gz'].includes(name) ||
    // 2027-01-02 ray-traced covers and frames of three homepage cards (new dated folders; tools/ray-traced-20270206/README.md).
    ['assets/editorial/home-traced-20270206/', 'assets/exploded/home-traced-20270206/'].some(prefix => name.startsWith(prefix)) || name === 'assets/exploded/manifest-white-20270206.json' ||
    // 2027-01-02 ray-traced pictures of five more cards are in home-traced-20270207 too (tools/ray-traced-20270207/README.md).
    // 2027-01-02 the steering's printed lower bearing cage: its package, and every picture, line drawing and film that shows it (new dated folders; tools/steering-cage-20270207/README.md).
    ['assets/studio-motion/steering-cage-20270207/', 'assets/editorial/home-models-20270207/', 'assets/editorial/lines-20270207/', 'assets/editorial/steering-cage-20270207/', 'assets/exploded/steering-cage-20270207/', 'assets/detail-drawing-20270207/', 'assets/detail-drawing-home-20270207/', 'assets/editorial/home-traced-20270207/', 'assets/exploded/home-traced-20270207/', 'assets/whole-loop-20270207/'].some(prefix => name.startsWith(prefix)) || ['assets/exploded/manifest-detail-white-20270207.json', 'assets/exploded/manifest-white-20270207.json'].includes(name) ||
    // 2027-01-02 the Approach section's film and its photograph (new dated folder; tools/whole-loop-20270206/README.md).
    name.startsWith('assets/whole-loop-20270206/') ||
    // Project Arcade: what the games and the hall bring with them (new dated folders; tools/studio-play-20270119/README.md).
    /^assets\/play\/2027(?:01\d\d|020[1234])\//.test(name);
  assert.deepEqual(changed.filter(name => !presentationAssets(name)), [], 'Original source geometry, scientific figures and immutable assets remain unchanged');
});

const rendered = new Map();
for (const key of shown) {
  await check(`${key}: both modes render compact chapters and complete original evidence`, async () => {
    const main = await render(key); const studio = await render(key, { studio: true }); rendered.set(key, { main, studio });
    const editorial = current.caseStudyData[key], project = original.projectData[key], supplement = original.caseStudySupplements[key] || {};
    for (const h of [main, studio]) {
      const ids = h.root.querySelectorAll('[id]').map(node => node.id);
      assert.equal(new Set(ids).size, ids.length, 'No duplicate content IDs');
      assert.equal(content(h.document.getElementById('case-title')), project.title + '.');
      assert.equal(content(h.root.querySelector('.next-name')), current.projectData[editorial.next].title + '.');
      const extras = h.root.querySelectorAll('.gallery-item').length > 0;
      assert.equal(!!h.document.getElementById('evidence'), extras, 'No empty picture section');
      assert.equal(!!h.root.querySelector('a[href="#evidence"]'), extras, 'No dangling gallery tab');
      assert.equal(content(h.document.getElementById('verification-title')), 'Results.');
      assert.equal(content(h.root.querySelector('.chapter-nav a[href="#verification"]')), 'Results');
      for (const chapter of editorial.chapters) {
        const section = h.document.getElementById(chapter.id);
        assert.equal(content(section.querySelector('h2')), normalize(chapter.title));
        const copy = section.querySelector('.chapter-copy');
        const paragraphs = copy.querySelectorAll('p').filter(node => !node.classList.contains('eyebrow'));
        assert.deepEqual(paragraphs.map(content), chapter.paragraphs.map(normalize), `${key}/${chapter.id}: compact paragraphs`);
        assert(paragraphs[0].classList.contains('chapter-lead'), `${key}/${chapter.id}: conclusion lead`);
        const record = h.document.getElementById(`record-chapter-${chapter.id}`);
        assert.equal(record.tagName, 'DETAILS'); assert.equal(record.open, false);
        assert(h.document.getElementById('record').contains(record));
        assert.deepEqual(record.querySelectorAll('p').map(content), chapter.detailParagraphs.map(normalize), `${key}/${chapter.id}: complete reading depth`);
        assert(section.querySelector(`a[href="#record-chapter-${chapter.id}"]`), `${key}/${chapter.id}: reachable full record`);
      }
      for (const [, text] of editorial.summary) containsText(h.root.querySelector('.case-summary'), text);
      containsText(h.document.getElementById('brief'), editorial.engineering.goal);
      editorial.engineering.constraints.forEach(text => containsText(h.document.getElementById('brief'), text));
      const table = h.root.querySelector('.verification-table'); assert.equal(table.tagName, 'TABLE');
      const rows = table.querySelectorAll('tbody tr'); assert.equal(rows.length, editorial.engineering.checks.length);
      for (const [index, row] of rows.entries()) {
        const cells = row.children; assert.equal(cells.length, 3); assert.equal(cells[0].getAttribute('scope'), 'row');
        const [criterion, method, finding, basis] = editorial.engineering.checks[index];
        containsText(cells[0], criterion); containsText(cells[1], method); containsText(cells[2], finding); containsText(cells[2], basis === 'DR design comparison' ? 'Design comparison' : basis);
        assert(cells[1].getAttribute('data-label') || cells[1].querySelector('.verification-cell-label'), 'Mobile method label');
        assert(cells[2].getAttribute('data-label') || cells[2].querySelector('.verification-cell-label'), 'Mobile finding label');
      }
      containsText(h.document.getElementById('verification'), editorial.engineering.iteration);
      const record = h.document.getElementById('record');
      containsText(record, project.summary); (project.highlights || []).forEach(text => containsText(record, text));
      for (const detail of project.details || []) { containsText(record, detail.title); detail.points.forEach(text => containsText(record, text)); }
      (project.tools || []).forEach(text => containsText(record, text));
      for (const section of supplement.sections || []) { const node = h.document.getElementById(section.id); containsText(node, section.title); for (const item of section.items) { containsText(node, item.label); containsText(node, item.value); } }
      for (const [label, value] of [...(project.spec?.meta || []), ...(project.spec?.stats || [])]) { containsText(record, label); containsText(record, value); }
      for (const download of [...(project.downloads || []), ...(editorial.downloads || [])]) { const link = record.querySelectorAll('a').find(a => a.getAttribute('href') === download.href); assert(link?.hasAttribute('download')); containsText(link, download.label); }
      for (const source of project.sources || []) { const link = record.querySelectorAll('a').find(a => a.getAttribute('href') === source.href); assert(link); containsText(link, source.label); }
      if (supplement.bom) {
        const rows = h.root.querySelectorAll('.bom-table tbody tr'); assert.equal(rows.length, supplement.bom.rows.length);
        supplement.bom.rows.forEach((row, index) => [row.component, row.note, row.quantity, row.status].filter(value => value !== undefined).forEach(value => containsText(rows[index], value)));
      }
      for (const link of h.root.querySelectorAll('a[href^="#"]')) assert(h.document.getElementById(decodeURIComponent(link.hash.slice(1))), `Broken anchor ${link.hash}`);
      const hero = h.root.querySelector('.case-hero'); for (const hash of ['#brief', '#verification', '#motion']) assert(hero.querySelector(`a[href="${hash}"]`), `Early ${hash} shortcut`);
      assert(h.root.innerHTML.indexOf('class="case-reading-actions"') < h.root.innerHTML.indexOf('id="motion"'), 'Reading shortcuts precede pinned model');
      const next = h.root.querySelector('.next-link'); assert.equal(new URL(next.href).searchParams.get('project'), editorial.next);
      // polish-20261222: the block's one link holds the next project's own cover; the contact links are outside it.
      assert.match(next.querySelector('.next-cover img').getAttribute('src'), new RegExp(`/${editorial.next}-wide-1800\\.webp$`)); assert.equal(next.querySelectorAll('a').length, 0);
      assert(!next.querySelector('.case-contact') && h.root.querySelector('.next-section .case-contact'), 'Contact links sit outside the next-project link');
    }
    for (const selector of ['.case-summary', '#brief', '.chapter', '#verification', '#evidence', '#record', '#bom']) assert.deepEqual(main.root.querySelectorAll(selector).map(content), studio.root.querySelectorAll(selector).map(content), `${key}: identical ${selector} in both modes`);
  });
}

await check('Scientific figures receive wide chapters; photo / CAD pairs and the original formula stay distinct', () => {
  // guides-20261222: every plot and document keeps chapter-wide (phones and tablets stack them all), and the shape adds
  // one more class. Up to 1.5 times as wide as high stands beside its text on desktop; about twice as wide slides on
  // phones; the two 16:9 CFD plots do neither. The list is exact, so a new figure has to be placed on purpose.
  const beside = ['steering/decisions', 'steering/validation', 'scanner/decisions', 'scanner/validation', 'seat/validation', 'materialTest/constraint', 'materialTest/direction', 'materialTest/bending', 'jacket/model', 'jacket/build-test'];
  const slide = ['brakeSim/hardware'], fixed = ['brakeSim/validation'];
  let pairedCount = 0; const seen = new Set();
  for (const key of shown) for (const h of Object.values(rendered.get(key))) {
    const gallery = galleryFor(key); const supplement = current.caseStudySupplements[key] || {};
    for (const chapter of current.caseStudyData[key].chapters) {
      const section = h.document.getElementById(chapter.id); const figure = section.querySelector('.chapter-figure');
      if (!figure) continue; // Previously used source images remain deduplicated.
      const replacement = supplement.chapterImages?.[chapter.id];
      const expectedIndex = replacement ? gallery.findIndex(image => image.src === replacement.src) : chapter.image;
      const button = figure.querySelector('[data-image]'); assert.equal(Number(button.dataset.image), expectedIndex);
      const image = gallery[expectedIndex]; const metadata = supplement.media?.[image.src] || current.caseStudyMedia[image.src] || {};
      const displayed = figure.querySelector('img');
      assert.equal(displayed.getAttribute('src'), metadata.src || image.thumbnail || image.src, 'Uses the same existing image');
      assert.equal(displayed.getAttribute('alt'), metadata.alt || image.alt, 'Preserves source description');
      containsText(figure, replacement?.evidence || chapter.evidence); containsText(figure, replacement?.note || chapter.note);
      if (key === 'pool' && chapter.id === 'iteration') {
        assert.deepEqual(section.querySelectorAll('[data-image]').map(button => Number(button.dataset.image)), [3, 4, 5]);
        containsText(section, chapter.pairCaption);
      }
      if (metadata.kind === 'plot' || metadata.kind === 'document') {
        const place = `${key}/${chapter.id}`; seen.add(place);
        assert(section.classList.contains('chapter-wide'), `${place}: readable scientific/document figure`);
        assert.equal(section.classList.contains('chapter-beside'), beside.includes(place), `${place}: beside its text on desktop`);
        assert.equal(section.classList.contains('chapter-slide'), slide.includes(place), `${place}: slides on phones`);
        assert.equal(button.tagName, 'BUTTON'); assert.equal(button.classList.contains('image-affordance'), !fixed.includes(place), `${place}: a "+" that leaves the picture is itself the button`);
        assert.equal(!!figure.querySelector('.plot-strip'), slide.includes(place), `${place}: only a sliding plot has a strip`);
      }
      if (metadata.kind === 'photo' || metadata.kind === 'cad') { pairedCount++; assert(!section.classList.contains('chapter-wide') && !section.classList.contains('chapter-equation'), `${key}/${chapter.id}: original paired presentation`); }
    }
  }
  assert(pairedCount > 0); assert.deepEqual([...seen].sort(), [...beside, ...slide, ...fixed].sort());
  for (const h of Object.values(rendered.get('brakeSim'))) assert(h.document.getElementById('decisions').classList.contains('chapter-equation'), 'Wide, short thermal equation uses compact figure treatment');
});

await check('All original gallery items remain accessible through lightbox navigation in both modes', () => {
  let references = 0;
  for (const key of shown) {
    const gallery = galleryFor(key); references += gallery.length;
    for (const h of Object.values(rendered.get(key))) {
      const button = h.root.querySelector('[data-image]'); assert(button, key);
      h.click(button); const start = Number(button.dataset.image);
      for (let offset = 0; offset < gallery.length; offset++) {
        const index = (start + offset) % gallery.length; const image = gallery[index];
        assert.equal(h.document.getElementById('lightbox-original').getAttribute('href'), image.src);
        assert.equal(content(h.document.getElementById('lightbox-title')), normalize(image.caption || image.alt));
        h.click(h.document.getElementById('lightbox-next'));
      }
      h.click(h.document.getElementById('lightbox-close'));
      assert.equal(h.document.activeElement, button, 'Gallery close restores the opener focus');
    }
  }
  // 100 until polish-20261222, when one CFD screenshot left (approved-edits-20261222-cfd.json).
  assert.equal(references, 102); // the Mk.7 seat's sheet on white (2027-01-18); FTC render and three Pool Sniper stills; one worst-case life map instead of two (2026-12-27).
  for (const key of shown) for (const h of Object.values(rendered.get(key))) assert.doesNotMatch(h.root.innerHTML, /ansys-cfd-(agent-orchestration|smooth-cp-validation)/, `${key}: the replaced chat screenshots stay out`);
});

await check('Archive links, initial deep links, hash changes, and retained-studio restoration open their records', async () => {
  for (const key of shown) for (const studio of [false, true]) {
    const h = rendered.get(key)[studio ? 'studio' : 'main'];
    for (const chapter of current.caseStudyData[key].chapters) {
      const hash = `#record-chapter-${chapter.id}`; const target = h.document.getElementById(hash.slice(1));
      const event = h.click(h.document.getElementById(chapter.id).querySelector(`a[href="${hash}"]`));
      assert(target.open, `${key}/${chapter.id}: click opens archive`);
      assert.equal(event.defaultPrevented, false, 'Standalone anchor retains native browser navigation');
      target.open = false; h.hash(hash); assert(target.open, 'Hash change opens archive'); target.open = false;
    }
    assert.equal(h.historyChanges.length, 0, 'Opening records does not rewrite standalone history');
    const firstHash = `#record-chapter-${current.caseStudyData[key].chapters[0].id}`;
    const initial = await render(key, { studio, hash: firstHash });
    assert(initial.document.getElementById(firstHash.slice(1)).open, `${key}: initial archive hash opens`);
  }
  const h = await render('steering', { studio: true, embedded: true });
  const chapter = current.caseStudyData.steering.chapters[0]; const hash = `#record-chapter-${chapter.id}`;
  const target = h.document.getElementById(hash.slice(1));
  const event = h.click(h.document.getElementById(chapter.id).querySelector(`a[href="${hash}"]`));
  assert(event.defaultPrevented, 'Retained frame bridge owns navigation');
  assert.equal(h.messages.at(-1).type, 'navigate'); assert(h.messages.at(-1).url.endsWith(hash));
  h.receive(h.messages.at(-1).url);
  assert(target.open, 'Delegated studio navigation opens target when parent applies the location');
  target.open = false;
  h.receive(`https://portfolio.test/project-3d.html?project=steering${hash}`);
  assert(target.open, 'Parent-driven Back/Forward restoration opens archived detail');
  assert.equal(h.history.state.retained, 'state');
  const legacy = await render('steering', { studio: true, legacy: true });
  assert.equal(legacy.location.searchParams.get('project'), 'steering'); assert.equal(legacy.location.hash, '');
});

await check('The page continuity bootstrap is identical on all three pages, filters only the aborted-transition rejection and skips the transition on a slow connection', async () => {
  const filter = 'addEventListener("unhandledrejection",function(e){var r=e.reason;if(r&&r.name==="InvalidStateError"&&/^Transition was aborted/.test(r.message||""))e.preventDefault();});';
  const scrolls = [];
  const boots = await Promise.all(['index.html', 'case-study.html', 'project-3d.html'].map(async (name) => {
    const html = await read(name);
    const lines = html.split('\n');
    const boot = lines.find((line) => line.includes('w.__vtBoot='))?.trim();
    assert(boot, `${name} has the inline bootstrap`);
    assert(boot.startsWith('<script>(function(){var d=document,'), `${name}: the bootstrap has its expected start`);
    assert(!boot.includes('unhandledrejection'), `${name}: the filter is not left in the bootstrap`);
    const charset = lines.findIndex((line) => line.includes('<meta charset='));
    assert.equal(lines[charset + 1].trim(), `<script id="kw-vt-filter">${filter}</script>`, `${name}: the filter comes right after <meta charset>`);
    assert.equal(html.indexOf('<script'), html.indexOf('<script id="kw-vt-filter">'), `${name}: the filter is the first script`);
    assert(Buffer.byteLength(html.slice(0, html.indexOf(filter) + filter.length)) < 300, `${name}: the filter ends in the first 300 bytes`);
    // refresh-20261107: script#kw-scroll (history.scrollRestoration = "manual") is part A's last line, right after the bootstrap.
    // fix-r1: it reads sessionStorage before it sets the manual mode (blocked storage leaves the browser's restoration alone).
    const at = lines.findIndex((line) => line.includes('w.__vtBoot='));
    assert(lines[at + 2]?.trim().startsWith('<script id="kw-scroll">(function(){var s;try{s=sessionStorage;s.getItem("kw-vt")}catch(x){return}try{history.scrollRestoration="manual";'), `${name}: the scroll script follows the bootstrap`);
    // fix-r3: without the Navigation API, positions are keyed by URL and restored on popstate (a same-page Back/Forward).
    assert(lines[at + 2].includes('else{c=K();addEventListener("click",') && lines[at + 2].includes('addEventListener("popstate",function(){var y;try{s.setItem(c,String(Math.round(scrollY)))}catch(x){}c=K();y=G();if(y>=0)J(y)})}'), `${name}: the no-Navigation-API fallback`);
    scrolls.push(lines[at + 2].trim());
    return boot;
  }));
  assert.equal(new Set(boots).size, 1, 'head-block.cjs generates one bootstrap for all three pages');
  assert.equal(new Set(scrolls).size, 1, 'and one scroll script');
  // The pageswap decision, run for real: only the destination and the connection decide it.
  const code = boots[0].slice('<script>'.length, -'</script>'.length);
  const leave = (connection, to = 'https://x.test/case-study.html?project=scanner') => {
    const listeners = {}; const element = { remove() {}, isConnected: false };
    const window = { sessionStorage: { getItem: () => null, removeItem() {} }, CSSViewTransitionRule() {}, onpagereveal: null, onpageswap: null, addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); } };
    window.top = window;
    const context = {
      window,
      document: { getElementById: () => element, readyState: 'loading', addEventListener() {}, documentElement: {}, head: { appendChild() {} }, createElement: () => ({}) },
      navigator: connection ? { connection } : {},
      location: { href: 'https://x.test/index.html', origin: 'https://x.test', pathname: '/index.html', search: '' },
      performance: { now: () => 0, getEntriesByType: () => [] },
      URL, JSON, innerWidth: 1440, innerHeight: 900, setTimeout() {}, MutationObserver: class { observe() {} disconnect() {} },
    };
    vm.runInNewContext(code, context);
    let skipped = false;
    const done = Promise.resolve();
    listeners.pageswap[0]({ viewTransition: { ready: done, finished: done, updateCallbackDone: done, skipTransition() { skipped = true; } }, activation: { entry: { url: to } } });
    return { skipped, slow: window.__vtBoot.slow };
  };
  for (const connection of [undefined, { effectiveType: '4g', downlink: 10 }, { effectiveType: '4g', downlink: 1.65 }, { effectiveType: '4g', downlink: 0.7 }, { effectiveType: '4g', downlink: 0 }, { effectiveType: '4g' }]) {
    assert.equal(leave(connection).skipped, false, `a transition stays on ${JSON.stringify(connection)}`);
  }
  for (const connection of [{ effectiveType: '3g', downlink: 5 }, { effectiveType: '2g', downlink: 10 }, { effectiveType: 'slow-2g' }, { effectiveType: '4g', downlink: 0.4 }, { effectiveType: '4g', downlink: 0.65 }]) {
    assert.deepEqual(leave(connection), { skipped: true, slow: true }, `a transition is skipped on ${JSON.stringify(connection)}`);
  }
  for (const to of ['https://x.test/experience.html', 'https://x.test/404.html', 'https://x.test/assets/kefan-wu-resume.pdf', 'https://x.test/case-study.html?project=scanner&vt=off', 'https://y.test/index.html']) {
    assert.deepEqual(leave({ effectiveType: '4g', downlink: 10 }, to), { skipped: true, slow: false }, `no transition to ${to}, and not for a slow connection`);
  }
  for (const to of ['https://x.test/', 'https://x.test/index.html#project-scanner', 'https://x.test/project-3d.html?project=scanner']) {
    assert.equal(leave({ effectiveType: '4g', downlink: 10 }, to).skipped, false, `a transition stays to ${to}`);
  }
});

console.log(`Passed ${checks} readability groups: 17 projects, 68 verbatim chapter archives, both page modes, 102 gallery references, and native / retained navigation. CSS geometry requires the separate browser checks.`);
